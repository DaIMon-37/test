const supabase = require("../config/supabase");

exports.createParty = async (req, res) => {
    try {
        const hostId = req.user.id;
        const { title, privacy, videoUrl, description, language } = req.body;
        const code = Math.random().toString(36).substring(2, 8).toUpperCase();

        const insertData = {
            code,
            host_id: hostId,
            title: title || "Watch Party",
            privacy: privacy || "public",
            video_url: videoUrl || null,
            description: description || null,
            language: language || "English",
        };

        const { data, error } = await supabase
            .from("parties")
            .insert([insertData])
            .select()
            .single();

        if (error) {
            // If columns don't exist yet, fall back gracefully without optional fields
            const fallback = { code, host_id: hostId, title: insertData.title, privacy: insertData.privacy, video_url: insertData.video_url };
            const { data: d2, error: e2 } = await supabase.from("parties").insert([fallback]).select().single();
            if (e2) return res.status(400).json({ message: "Failed to create party", error: e2.message });
            await supabase.from("party_members").insert([{ party_id: d2.id, user_id: hostId }]);
            return res.json({ message: "Party created", party: { ...d2, description: description || null, language: language || "English" } });
        }

        await supabase.from("party_members").insert([{ party_id: data.id, user_id: hostId }]);
        res.json({ message: "Party created", party: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.joinParty = async (req, res) => {
    try {
        const userId = req.user.id;
        const { code } = req.body;

        const { data: party, error: partyError } = await supabase
            .from("parties")
            .select("*")
            .eq("code", code.toUpperCase())
            .maybeSingle();

        if (partyError || !party)
            return res.status(404).json({ message: "Party not found" });

        const { data: existing } = await supabase
            .from("party_members")
            .select("id")
            .eq("party_id", party.id)
            .eq("user_id", userId)
            .maybeSingle();

        if (!existing)
            await supabase.from("party_members").insert([{ party_id: party.id, user_id: userId }]);

        res.json({ message: "Joined party successfully", party });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.leaveParty = async (req, res) => {
    try {
        const userId = req.user.id;
        const { partyId } = req.body;
        await supabase.from("party_members").delete().eq("party_id", partyId).eq("user_id", userId);
        res.json({ message: "Left party successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getParty = async (req, res) => {
    try {
        const { code } = req.params;
        const { data: party, error } = await supabase
            .from("parties")
            .select("*")
            .eq("code", code.toUpperCase())
            .maybeSingle();

        if (error || !party)
            return res.status(404).json({ message: "Party not found" });

        res.json({ party });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updatePartySettings = async (req, res) => {
    try {
        const { code } = req.params;
        const userId = req.user.id;
        const { title, privacy, description, language, chatEnabled, allowLinks, playbackPerm } = req.body;

        const { data: party, error: findError } = await supabase
            .from("parties")
            .select("*")
            .eq("code", code.toUpperCase())
            .maybeSingle();

        if (findError || !party)
            return res.status(404).json({ message: "Party not found" });

        if (party.host_id !== userId)
            return res.status(403).json({ message: "Only the host can update settings" });

        const updates = {};
        if (title && title.trim()) updates.title = title.trim();
        if (privacy && ["public", "private"].includes(privacy)) updates.privacy = privacy;
        if (description !== undefined) updates.description = description;
        if (language) updates.language = language;
        if (chatEnabled !== undefined) updates.chat_enabled = chatEnabled;
        if (allowLinks !== undefined) updates.allow_links = allowLinks;
        if (playbackPerm && ["host", "everyone"].includes(playbackPerm)) updates.playback_perm = playbackPerm;

        const { data, error } = await supabase
            .from("parties")
            .update(updates)
            .eq("id", party.id)
            .select()
            .single();

        if (error) return res.status(400).json({ message: "Failed to update settings" });

        res.json({ message: "Settings updated", party: data });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getPublicParties = async (req, res) => {
    try {
        const { language, search } = req.query;

        let query = supabase
            .from("parties")
            .select(`
                id, code, title, privacy, language, description, video_url, created_at,
                host_id,
                users!parties_host_id_fkey ( username )
            `)
            .eq("privacy", "public")
            .order("created_at", { ascending: false })
            .limit(50);

        if (language && language !== "All") query = query.eq("language", language);
        if (search) query = query.ilike("title", `%${search}%`);

        const { data, error } = await query;
        if (error) return res.status(400).json({ message: "Failed to fetch rooms", error: error.message });

        res.json({ rooms: data || [] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteParty = async (req, res) => {
    try {
        const { code } = req.params;
        const userId = req.user.id;

        const { data: party, error: findError } = await supabase
            .from("parties")
            .select("*")
            .eq("code", code.toUpperCase())
            .maybeSingle();

        if (findError || !party)
            return res.status(404).json({ message: "Party not found" });

        if (party.host_id !== userId)
            return res.status(403).json({ message: "Only the host can delete the party" });

        await supabase.from("party_members").delete().eq("party_id", party.id);
        await supabase.from("chat_messages").delete().eq("party_id", party.id);
        await supabase.from("parties").delete().eq("id", party.id);

        res.json({ message: "Party deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
