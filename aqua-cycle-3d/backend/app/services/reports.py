"""PDF treatment report generation with ReportLab."""

import io
from datetime import datetime, timezone

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from ..models import TreatmentSession
from ..serializers import decision_detail, iso

NAVY = colors.HexColor("#061525")
CYAN = colors.HexColor("#00A9C7")
AQUA = colors.HexColor("#13B8A6")
LIGHT = colors.HexColor("#EEF7FB")
MUTED = colors.HexColor("#5B7285")
WARN = colors.HexColor("#B4471E")


def _styles():
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "AquaTitle", parent=base["Title"], fontSize=20, textColor=NAVY, spaceAfter=2, alignment=0
        ),
        "subtitle": ParagraphStyle(
            "AquaSubtitle", parent=base["Normal"], fontSize=9, textColor=MUTED, spaceAfter=12
        ),
        "h2": ParagraphStyle(
            "AquaH2", parent=base["Heading2"], fontSize=12, textColor=CYAN, spaceBefore=12, spaceAfter=6
        ),
        "body": ParagraphStyle("AquaBody", parent=base["Normal"], fontSize=9, leading=13, textColor=NAVY),
        "small": ParagraphStyle("AquaSmall", parent=base["Normal"], fontSize=8, leading=11, textColor=MUTED),
        "warn": ParagraphStyle("AquaWarn", parent=base["Normal"], fontSize=8, leading=11, textColor=WARN),
    }


def build_session_report(session: TreatmentSession) -> bytes:
    buffer = io.BytesIO()
    styles = _styles()
    sample = session.collection
    detail = decision_detail(session) or {}
    final = {
        "ph": session.final_ph,
        "tds": session.final_tds_ppm,
        "turbidity": session.final_turbidity_ntu,
        "volume": session.final_volume_l,
    }

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"Aqua Cycle 3D Report {session.session_code}",
        author="Aqua Cycle 3D",
    )

    story = [
        Paragraph("AQUA CYCLE 3D", styles["title"]),
        Paragraph(
            "Smart Greywater Treatment Simulation and Irrigation Management — Treatment Report",
            styles["subtitle"],
        ),
    ]

    meta_rows = [
        ["Session ID", session.session_code, "Sample ID", sample.sample_code if sample else "—"],
        [
            "Water source",
            sample.source if sample else "—",
            "Sample volume",
            f"{sample.volume_l:.1f} L" if sample else "—",
        ],
        [
            "Collected",
            iso(sample.collected_at) if sample else "—",
            "Simulated",
            iso(session.started_at),
        ],
        ["Report generated", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"), "Model version", session.assumptions_version or "—"],
    ]
    meta = Table(meta_rows, colWidths=[30 * mm, 58 * mm, 30 * mm, 56 * mm])
    meta.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), LIGHT),
                ("TEXTCOLOR", (0, 0), (0, -1), MUTED),
                ("TEXTCOLOR", (2, 0), (2, -1), MUTED),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.white),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(meta)

    story.append(Paragraph("Water quality: measured initial vs simulated final", styles["h2"]))
    quality = Table(
        [
            ["Parameter", "Measured initial", "Simulated final", "Change"],
            [
                "pH",
                f"{sample.ph:.2f}" if sample else "—",
                f"{final['ph']:.2f}" if final["ph"] is not None else "—",
                f"{final['ph'] - sample.ph:+.2f}" if sample and final["ph"] is not None else "—",
            ],
            [
                "TDS (ppm)",
                f"{sample.tds_ppm:.0f}" if sample else "—",
                f"{final['tds']:.0f}" if final["tds"] is not None else "—",
                f"{final['tds'] - sample.tds_ppm:+.0f}" if sample and final["tds"] is not None else "—",
            ],
            [
                "Turbidity (NTU)",
                f"{sample.turbidity_ntu:.1f}" if sample else "—",
                f"{final['turbidity']:.1f}" if final["turbidity"] is not None else "—",
                f"{final['turbidity'] - sample.turbidity_ntu:+.1f}" if sample and final["turbidity"] is not None else "—",
            ],
            [
                "Volume (L)",
                f"{sample.volume_l:.1f}" if sample else "—",
                f"{final['volume']:.1f}" if final["volume"] is not None else "—",
                f"{final['volume'] - sample.volume_l:+.1f}" if sample and final["volume"] is not None else "—",
            ],
        ],
        colWidths=[40 * mm, 38 * mm, 38 * mm, 58 * mm],
    )
    quality.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E5EE")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(quality)

    story.append(Paragraph("Treatment stages completed", styles["h2"]))
    rows = [["#", "Stage", "pH", "TDS (ppm)", "Turbidity (NTU)", "Volume (L)"]]
    for stage in session.stages:
        rows.append(
            [
                str(stage.stage_order),
                Paragraph(stage.name, styles["small"]),
                f"{stage.ph:.2f}",
                f"{stage.tds_ppm:.0f}",
                f"{stage.turbidity_ntu:.2f}",
                f"{stage.volume_l:.1f}",
            ]
        )
    stages_table = Table(rows, colWidths=[8 * mm, 66 * mm, 24 * mm, 26 * mm, 30 * mm, 22 * mm])
    stages_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), AQUA),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E5EE")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(stages_table)

    story.append(Paragraph("Irrigation suitability decision", styles["h2"]))
    decision_text = detail.get("label") or "Not evaluated"
    reasons = detail.get("reasons") or []
    decision_block = [
        Paragraph(f"<b>{decision_text}</b>", styles["body"]),
        Spacer(1, 3),
        Paragraph(
            "Recommended next action: " + (detail.get("next_action") or "—"), styles["body"]
        ),
    ]
    for reason in reasons:
        decision_block.append(Paragraph(f"• {reason}", styles["small"]))
    story.append(KeepTogether(decision_block))

    story.append(Paragraph("Estimated environmental benefit", styles["h2"]))
    reused = (session.final_volume_l or 0) if session.decision == "permitted" else 0
    benefit = Table(
        [
            ["Metric", "Value"],
            ["Treated volume leaving storage", f"{session.final_volume_l or 0:.1f} L"],
            ["Volume approved for simulated irrigation", f"{reused:.1f} L"],
            ["Turbidity removed by model", f"{session.turbidity_removal_pct or 0:.1f} %"],
            ["TDS removed by model", f"{session.tds_removal_pct or 0:.1f} %"],
            ["Simulated microbial log reduction (UV model)", f"{session.log_reduction or 0:.2f} log₁₀"],
            ["Estimated freshwater saved (if fully applied)", f"{reused:.1f} L"],
        ],
        colWidths=[102 * mm, 72 * mm],
    )
    benefit.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), NAVY),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#D5E5EE")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, LIGHT]),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(benefit)

    story.append(Spacer(1, 12))
    disclaimer = (
        "<b>Simulation disclaimer.</b> This report is generated by a software simulation. Initial "
        "readings are user-supplied measurements; all post-treatment readings, removal percentages, "
        "UV log-reduction values and environmental benefits are model outputs based on configurable "
        "assumptions. No physical treatment was performed, no sensors are connected, and no "
        "laboratory analysis was carried out. The irrigation screening covers only pH, TDS and "
        "turbidity and does not establish microbiological safety. Do not use this report as evidence "
        "of potability, regulatory compliance or validated treatment performance."
    )
    story.append(Paragraph(disclaimer, styles["warn"]))
    story.append(Spacer(1, 6))
    story.append(
        Paragraph(
            "Aqua Cycle 3D · Simulation report · Generated "
            + datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
            styles["small"],
        )
    )

    document.build(story)
    return buffer.getvalue()
