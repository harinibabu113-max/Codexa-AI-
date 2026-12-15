# Codexa AI

## Run the application

Install dependencies with `npm install`, then start the frontend and backend in separate terminals:

```sh
npm run dev
node server/server.js
```

The backend listens only on `127.0.0.1:3001`. Chat generation requires `GEMINI_API_KEY` in the root `.env` file. Code Canvas Java/Python execution does not require the Gemini key, but it does require the relevant local runtime:

- Python 3, available through `py -3` on Windows or `python3` on other platforms.
- Java Development Kit, with both `javac` and `java` available on `PATH`.

Java programs are compiled using the declared class name (or `Main` if no class name is found); generated Java applications are instructed to define `Main` and a `main` method. Execution has a time limit and a 32 KB output limit. The local runner executes submitted code with the current user's operating-system permissions; it is not an isolated sandbox. Use it only for code you trust and never expose this backend to a network. Production deployment requires a separately configured, hardened execution sandbox.

### Document attachments

PDF, DOCX and UTF-8 TXT attachments are uploaded to the local backend and stored under `rag/data/uploads`; extracted text and upload metadata are stored under `rag/data/extracted` and `rag/data/metadata`. The uploader uses the existing `rag/venv` Python environment with `pypdf` and `python-docx`. To recreate the environment:

```sh
python -m venv rag/venv
rag/venv/Scripts/python -m pip install -r rag/requirements.txt
```

On non-Windows systems, use `rag/venv/bin/python` for the install command. Uploads are limited to 10 MB per file. A chat request can include up to 100,000 extracted characters and 10 MB of image data. PNG and JPEG images are sent to Gemini for visual analysis; OCR is not performed. Attachment names, types, sizes, and IDs are saved with successful user messages in the local conversation store, while uploaded originals remain in `rag/data` for later turns. When you send a message with attachments, extracted document text and supported image data are included as Gemini context; local file paths are not sent. Text is not embedded or indexed.

---

## Vite template notes

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
