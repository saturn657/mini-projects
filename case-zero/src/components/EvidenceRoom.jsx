import { useEffect, useState } from "react";

function EvidenceRoom({ onBack }) {
    const [reviewedIds, setReviewedIds] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem("case-zero-reviewed-evidence") || "[]");
            return Array.isArray(saved)
                ? saved.filter((id) => ["E-01", "E-02", "E-03"].includes(id))
                : [];
        } catch {
            return [];
        }
    });

    const [evidenceNotes, setEvidenceNotes] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem("case-zero-evidence-notes") || "{}");
            if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
            return Object.fromEntries(
                Object.entries(saved).filter(([id, note]) =>
                    ["E-01", "E-02", "E-03"].includes(id) && typeof note === "string"
                )
            );
        } catch {
            return {};
        }
    });

    const evidence = [
        {
            id: "E-01",
            name: "Unclaimed Briefcase",
            detail: "A leather briefcase found beneath seat 14.",
            type: "PHYSICAL EVIDENCE"
        },
        {
            id: "E-02",
            name: "Last Train Ticket",
            detail: "A ticket stamped at 11:32 PM.",
            type: "DOCUMENT"
        },
        {
            id: "E-03",
            name: "Station Photograph",
            detail: "A blurred figure near platform three.",
            type: "PHOTOGRAPH"
        }
    ];

    useEffect(() => {
        localStorage.setItem("case-zero-reviewed-evidence", JSON.stringify(reviewedIds));
    }, [reviewedIds]);

    useEffect(() => {
        try {
            localStorage.setItem("case-zero-evidence-notes", JSON.stringify(evidenceNotes));
        } catch {
            // Keep the current session usable if browser storage is unavailable.
        }
    }, [evidenceNotes]);

    function updateNote(id, value) {
        setEvidenceNotes((currentNotes) => ({ ...currentNotes, [id]: value.slice(0, 500) }));
    }

    function toggleReviewed(id) {
        setReviewedIds((currentIds) =>
            currentIds.includes(id)
                ? currentIds.filter((itemId) => itemId !== id)
                : [...currentIds, id]
        );
    }

    return (
        <div className="case-page">
            <header className="case-page-header">
                <button className="back-btn" onClick={onBack}>
                    ← BACK TO DASHBOARD
                </button>
                <span>EVIDENCE ROOM / #001</span>
            </header>

            <div className="case-banner">
                <p className="eyebrow">INVESTIGATION ARCHIVE</p>
                <h1>Evidence Room</h1>
                <p>Every object may hold an answer.</p>
            </div>

            <h2 className="evidence-count" aria-live="polite">
                {evidence.length} Pieces of Evidence · {reviewedIds.length} Reviewed
            </h2>

            <div className="evidence-grid">
                {evidence.map(item => {
                    const isReviewed = reviewedIds.includes(item.id);

                    return (
                        <article className="evidence-card" key={item.id}>
                            <span className="evidence-id">{item.id}</span>
                            <h3>{item.name}</h3>
                            <p>{item.detail}</p>
                            <small>{item.type}</small>
                            <label className="evidence-note-label" htmlFor={`note-${item.id}`}>INVESTIGATION NOTES</label>
                            <textarea
                                id={`note-${item.id}`}
                                className="evidence-note"
                                value={evidenceNotes[item.id] || ""}
                                onChange={(event) => updateNote(item.id, event.target.value)}
                                maxLength={500}
                                placeholder="Record a detail, question, or connection..."
                            />
                            <small className="evidence-note-count">{(evidenceNotes[item.id] || "").length}/500 characters · Saved on this device</small>
                            <button
                                type="button"
                                aria-pressed={isReviewed}
                                onClick={() => toggleReviewed(item.id)}
                                style={{
                                    marginTop: "18px",
                                    padding: "9px 12px",
                                    border: "1px solid #8d3940",
                                    borderRadius: "4px",
                                    background: isReviewed ? "#26362d" : "#291a1c",
                                    color: isReviewed ? "#a8d0b5" : "#e9c9c9",
                                    fontSize: "10px",
                                    letterSpacing: "1px",
                                    cursor: "pointer"
                                }}
                            >
                                {isReviewed ? "✓ REVIEWED" : "MARK AS REVIEWED"}
                            </button>
                        </article>
                    );
                })}
            </div>
        </div>
    );
}

export default EvidenceRoom;
