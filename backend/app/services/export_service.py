import io
import csv
from typing import List, Dict, Any, Optional
from datetime import datetime

# Openpyxl for Excel XLSX generation
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# ReportLab for PDF generation
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    KeepTogether
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas


class NumberedCanvas(canvas.Canvas):
    """Two-pass canvas to dynamically compute and render total page count."""
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#795548"))
        page_str = f"Page {self._pageNumber} of {page_count}"
        self.drawRightString(A4[0] - 36, 20, page_str)
        self.drawString(36, 20, "Confidential • MM School Management System Institutional Report")
        self.restoreState()


class ExportService:
    @staticmethod
    def sanitize_csv_value(val: Any) -> Any:
        """Prevent CSV formula injection by quoting values starting with formula operators."""
        if val is None:
            return ""
        s = str(val)
        if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
            return f"'{s}"
        return s

    @classmethod
    def generate_csv(cls, headers: List[str], rows: List[List[Any]]) -> bytes:
        """Generate RFC 4180 compliant CSV encoded with UTF-8 BOM for spreadsheet software."""
        output = io.StringIO()
        # Write UTF-8 BOM
        output.write("\ufeff")
        writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)
        
        # Write sanitized headers and rows
        writer.writerow([cls.sanitize_csv_value(h) for h in headers])
        for row in rows:
            writer.writerow([cls.sanitize_csv_value(cell) for cell in row])
        
        return output.getvalue().encode("utf-8")

    @classmethod
    def generate_excel(
        cls,
        sheets: Dict[str, Dict[str, Any]],
        title: str = "Institutional Report",
        school_name: str = "Delhi Public International School"
    ) -> bytes:
        """
        Generate a multi-sheet or single-sheet styled XLSX workbook using Openpyxl.
        sheets format: {
            "SheetName": {
                "headers": ["Col 1", "Col 2", ...],
                "rows": [[val1, val2, ...], ...]
            }
        }
        """
        wb = Workbook()
        # Remove default sheet
        wb.remove(wb.active)

        # Style definitions (Theme: Primary Brown #795548, Dark Brown #4E342E, Light Brown #EFEBE7)
        title_font = Font(name="Calibri", size=14, bold=True, color="4E342E")
        header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        header_fill = PatternFill(start_color="4E342E", end_color="4E342E", fill_type="solid")
        zebra_fill = PatternFill(start_color="FAF8F6", end_color="FAF8F6", fill_type="solid")
        regular_font = Font(name="Calibri", size=10, color="212121")
        
        thin_border = Border(
            left=Side(style="thin", color="E0E0E0"),
            right=Side(style="thin", color="E0E0E0"),
            top=Side(style="thin", color="E0E0E0"),
            bottom=Side(style="thin", color="E0E0E0"),
        )

        for sheet_name, data in sheets.items():
            ws = wb.create_sheet(title=sheet_name[:31])  # Excel sheet name limit is 31 chars
            
            # Title & Metadata block
            ws.append([school_name])
            ws.cell(row=1, column=1).font = title_font
            ws.append([f"{title} • Generated on {datetime.now().strftime('%Y-%m-%d %H:%M')}"])
            ws.cell(row=2, column=1).font = Font(name="Calibri", size=9, italic=True, color="795548")
            ws.append([])  # Blank spacer row

            headers = data.get("headers", [])
            rows = data.get("rows", [])

            # Write header row
            ws.append(headers)
            header_row_idx = 4
            for col_idx in range(1, len(headers) + 1):
                cell = ws.cell(row=header_row_idx, column=col_idx)
                cell.font = header_font
                cell.fill = header_fill
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.border = thin_border

            # Write data rows
            current_row_idx = header_row_idx + 1
            for row in rows:
                ws.append(row)
                is_even = (current_row_idx % 2 == 0)
                for col_idx in range(1, len(row) + 1):
                    cell = ws.cell(row=current_row_idx, column=col_idx)
                    cell.font = regular_font
                    cell.border = thin_border
                    if is_even:
                        cell.fill = zebra_fill
                    
                    # Auto format numeric values
                    if isinstance(cell.value, float):
                        cell.number_format = "#,##0.00"
                    elif isinstance(cell.value, int):
                        cell.number_format = "#,##0"

                current_row_idx += 1

            # Auto-fit column widths
            for col in ws.columns:
                max_len = 0
                col_letter = get_column_letter(col[0].column)
                for cell in col:
                    if cell.row < header_row_idx:
                        continue
                    if cell.value is not None:
                        max_len = max(max_len, len(str(cell.value)))
                ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

        buffer = io.BytesIO()
        wb.save(buffer)
        buffer.seek(0)
        return buffer.getvalue()

    @classmethod
    def generate_pdf(
        cls,
        title: str,
        headers: List[str],
        rows: List[List[Any]],
        school_name: str = "Delhi Public International School",
        subtitle: Optional[str] = None
    ) -> bytes:
        """
        Generate a PDF report using ReportLab with institutional headers,
        alternating table rows, and page count stamps.
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            leftMargin=36,
            rightMargin=36,
            topMargin=36,
            bottomMargin=40
        )
        
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "DocTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            textColor=colors.HexColor("#4E342E")
        )
        school_style = ParagraphStyle(
            "SchoolHeader",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=14,
            textColor=colors.HexColor("#795548")
        )
        meta_style = ParagraphStyle(
            "DocMeta",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8,
            leading=10,
            textColor=colors.HexColor("#8D6E63")
        )

        elements = []

        # Institution & Report Header
        elements.append(Paragraph(school_name.upper(), school_style))
        elements.append(Paragraph(title, title_style))
        meta_text = f"Report Date: {datetime.now().strftime('%B %d, %Y %I:%M %p')}"
        if subtitle:
            meta_text += f" | {subtitle}"
        elements.append(Paragraph(meta_text, meta_style))
        elements.append(Spacer(1, 14))

        # Format rows for table cells
        cell_style = ParagraphStyle(
            "CellNormal",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=8,
            leading=10,
            textColor=colors.HexColor("#212121")
        )
        header_cell_style = ParagraphStyle(
            "HeaderNormal",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            leading=10,
            textColor=colors.white
        )

        table_data = []
        # Header row
        table_data.append([Paragraph(str(h), header_cell_style) for h in headers])

        # Data rows
        for r in rows:
            table_data.append([Paragraph(str(cell if cell is not None else ""), cell_style) for cell in r])

        # Calculate dynamic column width
        avail_width = A4[0] - 72  # 595 - 72 = 523pt
        col_width = avail_width / max(1, len(headers))

        pdf_table = Table(table_data, colWidths=[col_width] * len(headers), repeatRows=1)
        pdf_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4E342E")),
            ("ALIGN", (0, 0), (-1, -1), "LEFT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 5),
            ("TOPPADDING", (0, 0), (-1, 0), 5),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#FAF8F6")]),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#E0E0E0")),
            ("TOPPADDING", (0, 1), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 1), (-1, -1), 4),
        ]))

        elements.append(pdf_table)

        doc.build(elements, canvasmaker=NumberedCanvas)
        buffer.seek(0)
        return buffer.getvalue()

