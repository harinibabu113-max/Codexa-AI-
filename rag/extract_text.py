import json
import sys
import zipfile
from pathlib import Path

from docx import Document
from pypdf import PdfReader

MAX_EXTRACTED_CHARACTERS = 2_000_000
MAX_DOCX_UNCOMPRESSED_BYTES = 50 * 1024 * 1024
MAX_DOCX_ENTRIES = 5_000
MAX_PDF_PAGES = 1_000


class DocumentExtractionError(Exception):
    pass


def extract_txt(path):
    try:
        content = path.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise DocumentExtractionError("TXT files must use UTF-8 encoding.") from error
    if "\x00" in content:
        raise DocumentExtractionError("The selected TXT file does not appear to be a text document.")
    if not content.strip():
        raise DocumentExtractionError("No text was found in the TXT document.")
    return content, None


def extract_pdf(path):
    with path.open("rb") as source:
        if source.read(5) != b"%PDF-":
            raise DocumentExtractionError("The selected file is not a valid PDF document.")

    try:
        reader = PdfReader(str(path), strict=False)
        if reader.is_encrypted:
            raise DocumentExtractionError("Password-protected PDF files are not supported.")
        if len(reader.pages) > MAX_PDF_PAGES:
            raise DocumentExtractionError(f"PDF files are limited to {MAX_PDF_PAGES} pages.")
        pages = [page.extract_text() or "" for page in reader.pages]
    except DocumentExtractionError:
        raise
    except Exception as error:
        raise DocumentExtractionError("The PDF could not be read. Check that it is not damaged.") from error

    content = "\n\n".join(page for page in pages if page.strip())
    if not content.strip():
        raise DocumentExtractionError("No selectable text was found in the PDF. Scanned documents require OCR.")
    return content, len(pages)


def extract_docx(path):
    try:
        with zipfile.ZipFile(path) as archive:
            entries = archive.infolist()
            if len(entries) > MAX_DOCX_ENTRIES:
                raise DocumentExtractionError("The DOCX contains too many internal files.")
            if sum(entry.file_size for entry in entries) > MAX_DOCX_UNCOMPRESSED_BYTES:
                raise DocumentExtractionError("The expanded DOCX content exceeds the 50 MB extraction limit.")
            if "word/document.xml" not in archive.namelist():
                raise DocumentExtractionError("The selected file is not a valid DOCX document.")
        document = Document(str(path))
    except DocumentExtractionError:
        raise
    except Exception as error:
        raise DocumentExtractionError("The DOCX could not be read. Check that it is not damaged.") from error

    sections = [paragraph.text for paragraph in document.paragraphs]
    for table in document.tables:
        sections.extend("\t".join(cell.text for cell in row.cells) for row in table.rows)
    for section in document.sections:
        sections.extend(paragraph.text for paragraph in section.header.paragraphs)
        sections.extend(paragraph.text for paragraph in section.footer.paragraphs)

    content = "\n".join(section for section in sections if section.strip())
    if not content.strip():
        raise DocumentExtractionError("No text was found in the DOCX document.")
    return content, None


def main():
    if len(sys.argv) != 3:
        raise DocumentExtractionError("Invalid text-extraction request.")

    source_path = Path(sys.argv[1])
    output_path = Path(sys.argv[2])
    extension = source_path.suffix.lower()

    if extension == ".pdf":
        content, pages = extract_pdf(source_path)
    elif extension == ".docx":
        content, pages = extract_docx(source_path)
    elif extension == ".txt":
        content, pages = extract_txt(source_path)
    else:
        raise DocumentExtractionError("Only PDF, DOCX and TXT documents can be processed.")

    if len(content) > MAX_EXTRACTED_CHARACTERS:
        raise DocumentExtractionError(
            f"Extracted text exceeds the {MAX_EXTRACTED_CHARACTERS:,} character limit."
        )
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(content, encoding="utf-8")
    print(json.dumps({"characters": len(content), "pages": pages}))


if __name__ == "__main__":
    try:
        main()
    except DocumentExtractionError as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(2)
    except Exception:
        print(json.dumps({"error": "The document could not be extracted."}))
        sys.exit(1)
