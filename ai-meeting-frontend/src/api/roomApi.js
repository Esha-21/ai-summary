// ──────────────────────────────────────────────────────────────────────────────
// api/roomApi.js
//
// Utility function for the room-end upload.
//
// WHY FormData and not JSON?
//   Blobs (binary audio data) cannot be serialised to JSON.  FormData lets us
//   attach the Blob as a file field alongside plain-text metadata fields —
//   multer on the backend then parses them out of the multipart body.
// ──────────────────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/**
 * Upload the combined audio Blob to the backend for transcription + summary.
 *
 * @param {Blob}   audioBlob      - MediaRecorder output (audio/webm)
 * @param {string} roomId         - WebRTC room identifier
 * @param {number} duration       - recording length in seconds
 * @param {number} participants   - number of participants (always 2)
 * @returns {Promise<{ meetingId: string }>}
 */
export async function uploadRoomAudio(audioBlob, roomId, duration, participants = 2) {
    const form = new FormData();

    // Append the audio blob with explicit filename so multer can detect the
    // extension and the Groq Whisper endpoint recognises the file type.
    form.append("audio", audioBlob, `meeting_${roomId}_${Date.now()}.webm`);
    form.append("roomId", roomId);
    form.append("duration", String(duration));
    form.append("participants", String(participants));

    const response = await fetch(`${API_BASE}/room/end`, {
        method: "POST",
        body: form,
        // Do NOT set Content-Type — the browser sets it automatically with the
        // correct multipart boundary when using FormData.
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(
            errorBody.message || `Server error ${response.status}: ${response.statusText}`
        );
    }

    return response.json(); // { meetingId }
}

// ── Scheduling API helpers ────────────────────────────────────────────────────

/**
 * Create a new scheduled meeting.
 * @param {{ title: string, scheduledAt: string, invitedEmails?: string[] }} data
 */
export async function scheduleMeeting(data) {
    const response = await fetch(`${API_BASE}/schedule`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || "Failed to schedule meeting");
    return response.json();
}

/** List all scheduled meetings */
export async function getScheduledMeetings() {
    const response = await fetch(`${API_BASE}/schedule`);
    if (!response.ok) throw new Error("Failed to fetch scheduled meetings");
    return response.json();
}

/** Get upcoming (scheduled + ongoing) meetings for dashboard widget */
export async function getUpcomingMeetings() {
    const response = await fetch(`${API_BASE}/schedule/upcoming`);
    if (!response.ok) throw new Error("Failed to fetch upcoming meetings");
    return response.json();
}

/** Mark a scheduled meeting as ongoing (call when entering WebRTC room) */
export async function startScheduledMeeting(id) {
    const response = await fetch(`${API_BASE}/schedule/${id}/start`, { method: "PUT" });
    if (!response.ok) throw new Error("Failed to start meeting");
    return response.json();
}

/** Mark a scheduled meeting as completed and optionally link AI summary */
export async function completeScheduledMeeting(id, summaryMeetingId) {
    const response = await fetch(`${API_BASE}/schedule/${id}/complete`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summaryMeetingId }),
    });
    if (!response.ok) throw new Error("Failed to complete meeting");
    return response.json();
}
