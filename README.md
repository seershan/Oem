# OEM Excel Parameter Comparator

Full-stack **Angular + Node.js** application that reads `.xlsx` / `.xls` files organized inside nested OEM folders, groups rows sharing the same **Description** across all OEMs, and separates each OEM's parameters into a side-by-side comparison table with Excel export.

## Project Structure

```text
oem-comparator/
├── oem-data/          # Drop your OEM folders & .xlsx files here
├── backend/           # Node.js + Express + SheetJS API (port 3000)
└── frontend/          # Angular standalone UI (port 4200)
```

## 1. Add Your OEM Excel Folders

Place your folders containing OEM subfolders and `.xlsx` files inside the **`oem-data/`** directory, for example:

```text
oem-data/
├── Folder_A/
│   ├── Bosch/
│   │   └── specs.xlsx
│   └── Siemens/
│       └── specs.xlsx
└── Folder_B/
    └── ABB/
        └── datasheet.xlsx
```

*(You can also upload folders directly from your computer in the browser UI without copying them into `oem-data/`.)*

## 2. Run the Backend (Node.js)

```bash
cd backend
npm install
npm start
```

The backend runs on `http://localhost:3000`.

## 3. Run the Frontend (Angular)

Open a second terminal:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser. `proxy.conf.json` automatically forwards `/api/*` requests to `http://localhost:3000`.

## 4. Upload to GitHub

```bash
git init
git add .
git commit -m "Initial commit: OEM Excel Parameter Comparator"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

The `oem-data/.gitkeep` file ensures the empty `oem-data/` folder is preserved in your GitHub repository.
