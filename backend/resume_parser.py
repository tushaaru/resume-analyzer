import pdfplumber

def extract_text(pdf_file) -> str:
    """Read every page of the PDF and join the text."""
    text = ""
    with pdfplumber.open(pdf_file) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()   # None for image-only pages
            if page_text:
                text += page_text + "\n"
    return text.strip()