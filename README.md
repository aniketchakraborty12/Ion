# ⚡ Ion

**The zero-friction, local-first micro expense tracker.**

> *Stop doing taxes. Start remembering your spending.*

Ion is a lightweight desktop application that lives quietly on your computer. It doesn't track your bank accounts, it doesn't categorize your purchases into 50 different folders, and it doesn't ask for your email address. You just type what you spent, hit Enter, and get on with your day.

---

## 🤔 Why Ion?

Most expense trackers feel like homework. Opening an app, waiting for it to sync, picking a category, and typing the vendor turns a simple task into a chore. Because of this, people abandon them after three days.

Ion removes the friction. It sits in your system tray. When you buy a $4.50 coffee, you open Ion, type `4.50 coffee`, and press Enter. The app disappears, and your total goes up. It takes less than two seconds.

## ✨ Features

### The Core
*   **Instant Input:** A single text box. Type the amount and a note (e.g., `12 lunch` or `lunch 12`), hit Enter, and you're done.
*   **Smart Parsing:** Ion understands what you mean. It extracts the numbers regardless of where you type them in the string.
*   **Instant Tally:** A large, clear display of your spending for *Today* and the *Current Week*.
*   **The Allowance Bar:** A visual progress bar sitting right below your totals, showing exactly how much of your weekly cash budget you’ve burned through.
*   **The "Oops" Button:** Made a typo? Hit `Undo` (or `Ctrl+Z`) and your last entry is instantly removed.

### The Experience
*   **System Tray Resident:** Ion doesn't clutter your taskbar. It lives in your system tray and can be pulled up instantly with a global keyboard shortcut (e.g., `Ctrl+Shift+E`).
*   **Time-Bucketing:** Entries automatically group by day. You don't have to look at a massive list from three months ago; just today's and this week's habits.
*   **Daily Nudge:** An optional, gentle desktop notification at a time you choose (e.g., 6:00 PM) to remind you how much you've spent today.

### Future Additions (Coming Soon)
*   **Spare Change Rounding:** Round up a $4.50 coffee to $5.00 and track your "virtual savings."
*   **Quick CSV Export:** One click to export the week's data for deep-dive analysis in Excel or Google Sheets.

---

## 🛡️ The Privacy Promise

Ion is **100% offline and local-first**. 

Your financial data is incredibly sensitive. Ion does not have servers. It does not connect to the internet. It does not use analytics. Your data is stored in a simple, local SQLite database on your hard drive. No one can sell your data if no one ever sees it.

---

## 🛠️ Tech Stack

Ion is built with modern technologies chosen specifically for speed, small file size, and privacy:

*   **Framework:** [Tauri](https://tauri.app/) – Because it uses the native OS webview, Ion is incredibly small (~5MB total size) and uses a fraction of the RAM compared to apps built with Electron.
*   **Backend:** [Rust](https://www.rust-lang.org/) – Handles the smart parsing, SQLite database management, and system tray integration safely and securely.
*   **Frontend:** [React](https://www.react.dev/) – A clean, minimalist UI built with web technologies.

---

## 📁 Project Structure

Ion leverages Tauri's dual-structure architecture, keeping the web frontend cleanly separated from the Rust backend.

```text
ion/
├── public/                          # Static assets for React
│   └── icons/                       # Favicon, etc.
├── src/                             # ⚛️ React Frontend
│   ├── App.tsx                      # Main app wrapper
│   ├── App.css                      # Global styles (dark mode, glassmorphism)
│   ├── main.tsx                     # React entry point
│   ├── components/                  # UI Pieces
│   │   ├── TallyDisplay.tsx         # Shows "Today" and "Week" totals
│   │   ├── AllowanceBar.tsx         # The weekly budget progress bar
│   │   ├── InputBar.tsx             # The single text box for expenses
│   │   └── UndoButton.tsx           # The "Oops" button
│   ├── hooks/                       # Custom React hooks
│   │   └── useExpenses.ts           # Handles state and calls Tauri commands
│   └── utils/                       # Frontend helpers
│       └── formatters.ts            # Formats numbers to currency strings
│
├── src-tauri/                       # 🦀 Tauri / Rust Backend
│   ├── Cargo.toml                   # Rust dependencies (sqlite, tauri)
│   ├── tauri.conf.json              # Tauri config (window size, system tray, shortcut)
│   ├── icons/                       # App icons for tray and OS installers
│   └── src/                         # Rust source code
│       ├── main.rs                  # Tauri entry point & system tray setup
│       ├── commands.rs              # #[tauri::command] functions (add, undo, get_tally)
│       ├── db.rs                    # SQLite initialization, inserts, deletes
│       └── parser.rs                # "Smart Parsing" logic (e.g., extracts 12.50 from "coffee 12.50")
│
├── package.json                     # Node dependencies (react, vite)
├── vite.config.ts                   # Vite config specifically for Tauri
└── README.md
```

---

## 🎨 App Design & Visual Structure

Because Ion is a "zero-friction" tool, it deliberately avoids looking like a traditional desktop app. There are no title bars, no sidebars, and no minimize/maximize buttons. It behaves like a spotlight search (macOS Spotlight or Raycast)—appearing over your current workspace and disappearing when you're done.

### State 1: Idle (Hidden)
The app is completely invisible. The only proof it exists is a small ⚡ icon sitting quietly in your OS system tray.

### State 2: Active (Summoned via `Ctrl+Shift+E`)
When the shortcut is pressed, a small, centered, borderless window appears. It uses a dark, semi-transparent background with a subtle blur effect so it feels like an overlay, not a distraction.

```text
┌──────────────────────────────────────────┐
│                                          │
│                                          │
│         ┌────────────────────┐           │
│         │                    │           │
│         │    TODAY: $24.50   │  <- Large, clear white font
│         │    WEEK:  $112.75  │  <- Slightly smaller, muted gray
│         │                    │           │
│         │ [████████░░░░] 56% │  <- Allowance Bar ($200 limit)
│         │                    │           │
│         │ ┌────────────────┐ │           │
│         │ │ 4.50 coffee    │ │  <- Auto-focused input box
│         │ └────────────────┘ │           │
│         │                    │           │
│         │        [ Undo ↩ ]  │  <- Subtle text button
│         │                    │           │
│         └────────────────────┘           │
│                                          │
└──────────────────────────────────────────┘
         (Underneath: Your current desktop/browser)
```

### State 3: Submission Flow
The user types `lunch 14` and hits `Enter`. The tally and the Allowance Bar update instantly (optimistic UI update). The window immediately closes and disappears back to the system tray. Total time elapsed: ~1.5 seconds.

### Design System Notes (For Production)
*   **Dimensions:** Fixed `350px` width by `230px` height. Resizing is disabled.
*   **Window Chrome:** Completely frameless (`decorations: false` in Tauri config).
*   **Colors:** Background uses semi-transparent dark gray (`rgba(30, 30, 30, 0.95)`) with a backdrop blur. The Allowance Bar uses a soft accent color (e.g., electric blue or green) that turns red as it approaches 100%.
*   **Typography:** A clean, modern sans-serif (like `Inter` or `SF Pro`) for UI elements, and a monospaced or tabular-nums font for the prices so the decimals line up perfectly.

---

## 🚀 Getting Started (For Developers)

Want to run Ion locally or contribute? Make sure you have Rust and Node.js installed on your machine.

### Prerequisites
- [Node.js](https://nodejs.org/) (v16 or higher)
- [Rust](https://www.rust-lang.org/tools/install) (via rustup)
- Tauri CLI (`cargo install tauri-cli`)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/aniketchakraborty12/ion.git

# 2. Navigate to the directory
cd ion

# 3. Install frontend dependencies
npm install

# 4. Run the app in development mode
npm run tauri dev
```

### Building for Production

To build a highly optimized, standalone installer for your operating system:

```bash
npm run tauri build
```
*You will find your installers in the `src-tauri/target/release/bundle/` directory.*

---

## 📜 License

This project is open source and available under the [MIT License](LICENSE).

---

**Made with ⚡ by Aniket Chakraborty**

*Because tracking your money shouldn't cost you your time or your privacy.*