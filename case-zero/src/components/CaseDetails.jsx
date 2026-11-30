import { useEffect, useState } from "react";

function CaseDetails({ onBack, onOpenEvidence }) {
    const [completedObjectives, setCompletedObjectives] = useState(() => {
        try {
            const saved = JSON.parse(localStorage.getItem("case-zero-objectives") || "[]");
            return Array.isArray(saved)
                ? saved.filter((index) => Number.isInteger(index) && index >= 0 && index < 4)
                : [];
        } catch {
            return [];
        }
    });

    useEffect(() => {
        localStorage.setItem("case-zero-objectives", JSON.stringify(completedObjectives));
    }, [completedObjectives]);

    const objectives = [
        "Examine all available evidence",
        "Interview the five suspects",
        "Reconstruct the timeline",
        "Identify the person responsible"
    ];

    function toggleObjective(index) {
        setCompletedObjectives((current) =>
            current.includes(index)
                ? current.filter((item) => item !== index)
                : [...current, index]
        );
    }

    return (
        <div className="case-page">
            <header className="case-page-header">
                <button onClick={onBack} className="back-btn">
                    ← BACK TO DASHBOARD
                </button>
                <span>CASE FILE / #001</span>
            </header>

            <div className="case-banner">
                <p className="eyebrow">CONFIDENTIAL INVESTIGATION</p>
                <h1>The Last Train</h1>
                <p>Blackwood Station · 11:47 PM</p>
            </div>

            <div className="case-layout">
                <section className="case-report">
                    <p className="eyebrow">INCIDENT REPORT</p>
                    <h2>What happened?</h2>

                    <p>
                        On the night of October 17, investigative journalist
                        Adrian Cole boarded the final train departing
                        Blackwood Station at 11:47 PM.
                    </p>

                    <p>
                        According to the railway records, the train reached
                        its destination. However, Adrian was nowhere to be
                        found. His luggage remained inside the compartment.
                    </p>

                    <p>
                        Five individuals were connected to the journalist
                        during the final hours before his disappearance.
                        Each has a different account of that night.
                    </p>

                    <div className="incident-warning">
                        WARNING: Some statements may be misleading.
                        Verify every detail before drawing conclusions.
                    </div>
                </section>

                <aside className="case-summary">
                    <p className="eyebrow">CASE INFORMATION</p>

                    <div>
                        <small>CASE NUMBER</small>
                        <strong>#001</strong>
                    </div>

                    <div>
                        <small>VICTIM</small>
                        <strong>Adrian Cole</strong>
                    </div>

                    <div>
                        <small>LAST KNOWN LOCATION</small>
                        <strong>Blackwood Station</strong>
                    </div>

                    <div>
                        <small>CASE STATUS</small>
                        <strong className="case-open">● OPEN</strong>
                    </div>

                    <div>
                        <small>PERSONS OF INTEREST</small>
                        <strong>05</strong>
                    </div>
                </aside>
            </div>

            <section className="objectives">
                <p className="eyebrow">YOUR OBJECTIVES</p>
                <h2>Investigation Checklist</h2>
                <p className="text-sm" style={{ color: "#918c87", marginBottom: "12px" }} aria-live="polite">
                    {completedObjectives.length} of {objectives.length} objectives completed
                </p>

                {objectives.map((objective, index) => {
                    const isCompleted = completedObjectives.includes(index);

                    return (
                        <label className="objective" key={objective} style={{ cursor: "pointer" }}>
                            <input
                                type="checkbox"
                                checked={isCompleted}
                                onChange={() => toggleObjective(index)}
                                aria-label={objective}
                                style={{ accentColor: "#a94b52", width: "16px", height: "16px" }}
                            />
                            <span>{String(index + 1).padStart(2, "0")}</span>
                            <p style={{
                                color: isCompleted ? "#77716c" : "#c2bab4",
                                textDecoration: isCompleted ? "line-through" : "none"
                            }}>
                                {objective}
                            </p>
                        </label>
                    );
                })}

                <button
                    type="button"
                    className="open-evidence-btn"
                    onClick={onOpenEvidence}
                >
                    OPEN EVIDENCE ROOM <span>↗</span>
                </button>
            </section>
        </div>
    );
}

export default CaseDetails;
