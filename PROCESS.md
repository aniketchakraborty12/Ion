# ⚡ Ion: Complete Build Process (Tailwind v4 Edition)

This document contains the exact step-by-step instructions, configurations, and source code required to build Ion from scratch using the modern Tailwind CSS v4.2 stack.

## Architecture: The "Addictive" Dynamic Background
1. **The Canvas:** A solid, deep rounded rectangle that dynamically shifts hue as you spend.
2. **The Motion:** Two large, heavily blurred "orbs" swim rapidly across the canvas using CSS keyframe animations, matching the dynamic canvas color.
3. **The Glass:** The UI sits inside a `backdrop-blur` container layered *over* the orbs, giving a premium frosted-glass effect without letting the messy OS desktop bleed through.
4. **The Bar & Colors:** The background, orbs, and progress bar smoothly transition from Green -> Yellow -> Red as you approach your weekly limit.
5. **The Flow:** A weekly budget prompt greets you at the start of each week (or on first launch), keeping your goals intentional.
6. **The Titlebar:** A custom, minimal drag-region with the ⚡ icon sits at the top since native OS decorations are disabled for the transparent effect.
7. **The Shortcut:** `Ctrl+Shift+E` summons or hides the window from anywhere on your desktop.
8. **The History:** A recent transactions list fills the lower half of the window so you always see your last 5 expenses at a glance.

---

## Phase 1: Scaffolding & Dependencies

### 1. Initialize Tauri
```bash
pnpm create tauri-app@latest
# Name: ion
# Frontend: React + TypeScript
# Package Manager: pnpm
cd ion
```

### 2. Install Tailwind CSS v4 (Vite Plugin), Tauri APIs & Global Shortcut
Tailwind v4 uses a dedicated Vite plugin instead of PostCSS. We need the Tauri v2 window API for our custom titlebar and the global shortcut plugin for `Ctrl+Shift+E`.
```bash
pnpm add tailwindcss @tailwindcss/vite @tauri-apps/api @tauri-apps/window
```

### 3. Configure Vite to use Tailwind
Open your `vite.config.ts` in the root directory and add the Tailwind plugin.

**`vite.config.ts`**
```typescript
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vitejs.dev/config/
export default defineConfig(async () => ({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
```

### 4. Install Rust Dependencies
Open `src-tauri/Cargo.toml` and update the `[dependencies]` block. Note the shift to Tauri v2, the addition of `chrono` for weekly limit tracking, and the global shortcut plugin:
```toml
[dependencies]
tauri = { version = "2", features = ["tray-icon"] }
tauri-plugin-global-shortcut = "2"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
rusqlite = { version = "0.29.0", features = ["bundled"] }
regex = "1.9.5"
chrono = "0.4"
```

---

## Phase 2: Tailwind CSS-First Configuration

In v4, **delete any `tailwind.config.js` or `postcss.config.js` files if they exist.** All configuration now happens directly inside your main CSS file using the `@theme` directive. Static color variables for the background/orbs are removed because they are now computed dynamically via React.

**`src/index.css`** (Delete everything else and replace with this)
```css
@import "tailwindcss";

/* =========================================
   TAILWIND V4 THEME CONFIGURATION
   ========================================= */
@theme {
  /* Custom UI Colors */
  --color-ion-text: #e2e8f0;
  --color-ion-dim: #94a3b8;
  --color-ion-placeholder: #475569;
  --color-ion-blue: #38bdf8;
  --color-glass-border: rgba(255, 255, 255, 0.15);
  --color-glass-bg: rgba(0, 0, 0, 0.25);

  /* Custom Animations & Keyframes */
  --animate-float-1: float-1 6s ease-in-out infinite;
  --animate-float-2: float-2 8s ease-in-out infinite;
  --animate-fade-in: fadeIn 200ms ease-out;

  @keyframes float-1 {
    0%, 100% { transform: translate(0, 0) scale(1); }
    20% { transform: translate(180px, -90px) scale(1.2); }
    40% { transform: translate(-100px, 140px) scale(0.85); }
    60% { transform: translate(140px, 70px) scale(1.15); }
    80% { transform: translate(-150px, -80px) scale(0.9); }
  }

  @keyframes float-2 {
    0%, 100% { transform: translate(0, 0) scale(1); }
    20% { transform: translate(-140px, 100px) scale(0.9); }
    40% { transform: translate(180px, -70px) scale(1.2); }
    60% { transform: translate(-120px, -120px) scale(1.1); }
    80% { transform: translate(100px, 120px) scale(0.85); }
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(6px); }
    to   { opacity: 1; transform: translateY(0); }
  }
}

/* =========================================
   BASE APP RESETS & UTILITIES
   ========================================= */
body {
  margin: 0;
  padding: 0;
  background-color: transparent; /* Required for Tauri transparent window */
  overflow: hidden;
}

* {
  -webkit-user-select: none;
  user-select: none;
}

/* Smooth transitions on dynamically-colored elements */
.theme-transition {
  transition: background-color 700ms ease, color 700ms ease;
}

/* Custom scrollbar for the transactions list */
.custom-scroll::-webkit-scrollbar {
  width: 4px;
}
.custom-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
}
.custom-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
```

---

## Phase 3: The Rust Backend (Tauri v2)

Create the modular files under `src-tauri/src/`.

**`src-tauri/src/db.rs`**
```rust
use rusqlite::{Connection, Result};
use std::path::PathBuf;
use std::sync::Mutex;

pub struct DbState(pub Mutex<Connection>);

#[derive(serde::Serialize, Clone)]
pub struct Expense {
    pub id: i64,
    pub amount: f64,
    pub description: String,
    pub timestamp: String,
}

pub fn init_db(app_dir: PathBuf) -> Result<Connection, String> {
    let db_path = app_dir.join("ion.db");
    let conn = Connection::open(db_path).map_err(|e| e.to_string())?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS expenses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            amount REAL NOT NULL,
            description TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    )
    .map_err(|e| e.to_string())?;

    conn.execute(
        "CREATE TABLE IF NOT EXISTS weekly_limits (
            week_id TEXT PRIMARY KEY,
            limit_amount REAL NOT NULL
        )",
        [],
    )
    .map_err(|e| e.to_string())?;

    Ok(conn)
}

pub fn insert_expense(
    conn: &Mutex<Connection>,
    amount: f64,
    description: &str,
) -> Result<(), String> {
    let db = conn.lock().map_err(|e| e.to_string())?;
    db.execute(
        "INSERT INTO expenses (amount, description, timestamp) VALUES (?1, ?2, datetime('now', 'localtime'))",
        [amount, description],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn undo_expense(conn: &Mutex<Connection>) -> Result<(), String> {
    let db = conn.lock().map_err(|e| e.to_string())?;
    db.execute(
        "DELETE FROM expenses WHERE id = (SELECT MAX(id) FROM expenses)",
        [],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

pub fn get_tally(conn: &Mutex<Connection>) -> Result<(f64, f64, f64), String> {
    let db = conn.lock().map_err(|e| e.to_string())?;

    let today: f64 = db
        .query_row(
            "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE date(timestamp) = date('now', 'localtime')",
            [],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    let week: f64 = db
        .query_row(
            "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE timestamp >= datetime('now', 'localtime', '-7 days')",
            [],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    let month: f64 = db
        .query_row(
            "SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE timestamp >= datetime('now', 'localtime', '-30 days')",
            [],
            |row| row.get(0),
        )
        .map_err(|e| e.to_string())?;

    Ok((today, week, month))
}

fn current_week_id() -> String {
    format!(
        "{}-W{:02}",
        chrono::Local::now().format("%Y"),
        chrono::Local::now().format("%W")
    )
}

pub fn get_weekly_limit(conn: &Mutex<Connection>) -> Result<Option<f64>, String> {
    let db = conn.lock().map_err(|e| e.to_string())?;
    let week_id = current_week_id();

    let result: Result<f64, _> = db.query_row(
        "SELECT limit_amount FROM weekly_limits WHERE week_id = ?1",
        [&week_id],
        |row| row.get(0),
    );

    match result {
        Ok(amount) => Ok(Some(amount)),
        Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
        Err(e) => Err(e.to_string()),
    }
}

pub fn set_weekly_limit(conn: &Mutex<Connection>, amount: f64) -> Result<(), String> {
    if amount <= 0.0 {
        return Err("Limit must be greater than 0".to_string());
    }
    let db = conn.lock().map_err(|e| e.to_string())?;
    let week_id = current_week_id();

    db.execute(
        "INSERT OR REPLACE INTO weekly_limits (week_id, limit_amount) VALUES (?1, ?2)",
        (&week_id, amount),
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

pub fn get_recent_expenses(
    conn: &Mutex<Connection>,
    limit: i32,
) -> Result<Vec<Expense>, String> {
    let db = conn.lock().map_err(|e| e.to_string())?;
    let mut stmt = db
        .prepare(
            "SELECT id, amount, description, timestamp FROM expenses ORDER BY id DESC LIMIT ?1",
        )
        .map_err(|e| e.to_string())?;

    let expenses = stmt
        .query_map([limit], |row| {
            Ok(Expense {
                id: row.get(0)?,
                amount: row.get(1)?,
                description: row.get(2)?,
                timestamp: row.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;

    Ok(expenses)
}
```

**`src-tauri/src/parser.rs`**
```rust
use regex::Regex;

pub struct ParsedExpense {
    pub amount: f64,
    pub description: String,
}

pub fn parse_input(input: &str) -> Result<ParsedExpense, String> {
    let re = Regex::new(r"(\d+\.?\d*)").map_err(|e| e.to_string())?;
    
    if let Some(caps) = re.find(input) {
        let amount = caps.as_str().parse::<f64>().map_err(|e| e.to_string())?;
        let description = re.replace(input, "").trim().to_string();
        
        if amount <= 0.0 { return Err("Amount must be > 0".to_string()); }
        Ok(ParsedExpense { amount, description })
    } else {
        Err("No valid number found".to_string())
    }
}
```

**`src-tauri/src/commands.rs`**
> **Important:** The `State` parameter is named `state` (not `db`) to avoid shadowing the `db` module.

```rust
use crate::db::{self, DbState, Expense};
use tauri::State;

#[tauri::command]
pub fn add_expense(input: &str, state: State<'_, DbState>) -> Result<(f64, f64, f64), String> {
    let parsed = crate::parser::parse_input(input)?;
    db::insert_expense(&state.0, parsed.amount, &parsed.description)?;
    db::get_tally(&state.0)
}

#[tauri::command]
pub fn undo_expense(state: State<'_, DbState>) -> Result<(f64, f64, f64), String> {
    db::undo_expense(&state.0)?;
    db::get_tally(&state.0)
}

#[tauri::command]
pub fn get_tally(state: State<'_, DbState>) -> Result<(f64, f64, f64), String> {
    db::get_tally(&state.0)
}

#[tauri::command]
pub fn get_weekly_limit(state: State<'_, DbState>) -> Result<Option<f64>, String> {
    db::get_weekly_limit(&state.0)
}

#[tauri::command]
pub fn set_weekly_limit(amount: f64, state: State<'_, DbState>) -> Result<(), String> {
    db::set_weekly_limit(&state.0, amount)
}

#[tauri::command]
pub fn get_recent_expenses(limit: i32, state: State<'_, DbState>) -> Result<Vec<Expense>, String> {
    db::get_recent_expenses(&state.0, limit)
}
```

**`src-tauri/src/main.rs`**
> **Important:** The global shortcut handler receives a `ShortcutEvent` struct — check `event.state == ShortcutState::Pressed`, not `event == ShortcutState::Pressed`.

```rust
mod commands;
mod db;
mod parser;

use db::DbState;
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Manager,
};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};

fn toggle_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

fn main() {
    tauri::Builder::default()
        // ── Global Shortcut Plugin ──
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        toggle_window(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            // ── Register Ctrl+Shift+E ──
            let shortcut =
                Shortcut::new(Some(Modifiers::CONTROL | Modifiers::SHIFT), Code::KeyE);
            app.global_shortcut().register(shortcut)?;

            // ── Database ──
            let handle = app.handle();
            let app_dir = handle
                .path()
                .app_data_dir()
                .expect("Failed to resolve app data dir");
            std::fs::create_dir_all(&app_dir).expect("Failed to create app data dir");
            let conn = db::init_db(app_dir).expect("Failed to init database");
            handle.manage(DbState(std::sync::Mutex::new(conn)));

            // ── System Tray ──
            let show_item = MenuItemBuilder::new("Show Ion").id("show").build(handle)?;
            let quit_item = MenuItemBuilder::new("Quit").id("quit").build(handle)?;

            let menu = MenuBuilder::new(handle)
                .item(&show_item)
                .separator()
                .item(&quit_item)
                .build()?;

            let _tray = TrayIconBuilder::new()
                .icon(handle.default_window_icon().cloned().unwrap())
                .menu(&menu)
                .tooltip("Ion — Ctrl+Shift+E")
                .on_tray_icon_event(|tray, event| match event {
                    TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } => toggle_window(tray.app_handle()),
                    _ => {}
                })
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => toggle_window(app),
                    "quit" => std::process::exit(0),
                    _ => {}
                })
                .build(handle)?;

            Ok(())
        })
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::Focused(false) = event {
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::add_expense,
            commands::undo_expense,
            commands::get_tally,
            commands::get_weekly_limit,
            commands::set_weekly_limit,
            commands::get_recent_expenses,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

---

## Phase 4: The React Frontend

Because we defined our custom variables in the `@theme` block, Tailwind v4 automatically generates utilities like `text-ion-text` and `animate-float-1`.

**`src/utils/colors.ts`**
```typescript
/**
 * Returns a unified color palette driven by a single hue value.
 * hue 120 = green (0% spent), hue 0 = red (100%+ spent).
 */
export const getThemeColors = (percentage: number) => {
  const hue = Math.max(0, 120 - percentage * 1.2);

  return {
    bg: `hsl(${hue}, 50%, 9%)`,
    orb1: `hsl(${hue}, 75%, 42%)`,
    orb2: `hsl(${hue}, 65%, 28%)`,
    bar: `hsl(${hue}, 85%, 55%)`,
  };
};
```

**`src/utils/formatters.ts`**
```typescript
export const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount);
};

export const formatTimestamp = (timestamp: string): string => {
    // SQLite datetime comes as "YYYY-MM-DD HH:MM:SS"
    const date = new Date(timestamp.replace(' ', 'T'));
    const now = new Date();

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterdayStart = new Date(todayStart.getTime() - 86400000);
    const entryStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    const time = date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });

    if (entryStart.getTime() === todayStart.getTime()) {
        return `Today, ${time}`;
    } else if (entryStart.getTime() === yesterdayStart.getTime()) {
        return `Yesterday, ${time}`;
    } else {
        const day = date.toLocaleDateString('en-US', { weekday: 'short' });
        return `${day}, ${time}`;
    }
};
```

**`src/hooks/useExpenses.ts`**
```typescript
import { useState, useEffect, useCallback } from 'react';
import { invoke } from '@tauri-apps/api/core';

interface Tally {
    today: number;
    week: number;
    month: number;
}

export interface Expense {
    id: number;
    amount: number;
    description: string;
    timestamp: string;
}

export const useExpenses = () => {
    const [tally, setTally] = useState<Tally>({ today: 0, week: 0, month: 0 });
    const [weeklyLimit, setWeeklyLimit] = useState<number | null>(null);
    const [inputValue, setInputValue] = useState('');
    const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);

    const needsLimit = weeklyLimit === null;
    const percentage =
        weeklyLimit && weeklyLimit > 0 ? (tally.week / weeklyLimit) * 100 : 0;

    const fetchRecentExpenses = useCallback(async () => {
        try {
            const expenses = await invoke<Expense[]>('get_recent_expenses', {
                limit: 5,
            });
            setRecentExpenses(expenses);
        } catch (error) {
            console.error(error);
        }
    }, []);

    useEffect(() => {
        invoke<number | null>('get_weekly_limit')
            .then((limit) => setWeeklyLimit(limit))
            .catch(console.error);

        invoke<[number, number, number]>('get_tally')
            .then((res) =>
                setTally({ today: res[0], week: res[1], month: res[2] }),
            )
            .catch(console.error);

        fetchRecentExpenses();
    }, [fetchRecentExpenses]);

    const setLimit = useCallback(async (amount: number) => {
        await invoke('set_weekly_limit', { amount });
        setWeeklyLimit(amount);
    }, []);

    const submitExpense = useCallback(async () => {
        if (!inputValue.trim()) return;
        const match = inputValue.match(/(\d+\.?\d*)/);
        if (match) {
            const tempAmount = parseFloat(match[1]);
            setTally((prev) => ({
                today: prev.today + tempAmount,
                week: prev.week + tempAmount,
                month: prev.month + tempAmount,
            }));
        }
        const currentInput = inputValue;
        setInputValue('');
        try {
            const res = await invoke<[number, number, number]>('add_expense', {
                input: currentInput,
            });
            setTally({ today: res[0], week: res[1], month: res[2] });
            fetchRecentExpenses();
        } catch (error) {
            console.error(error);
        }
    }, [inputValue, fetchRecentExpenses]);

    const undoExpense = useCallback(async () => {
        try {
            const res = await invoke<[number, number, number]>('undo_expense');
            setTally({ today: res[0], week: res[1], month: res[2] });
            fetchRecentExpenses();
        } catch (error) {
            console.error(error);
        }
    }, [fetchRecentExpenses]);

    return {
        tally,
        weeklyLimit,
        needsLimit,
        percentage,
        inputValue,
        setInputValue,
        submitExpense,
        undoExpense,
        setLimit,
        recentExpenses,
    };
};
```

### The Visual Components

**`src/components/FloatingOrb.tsx`**
```tsx
import React from 'react';

interface Props {
    color: string;
    size: string;
    position: string;
    animation: string;
}

export const FloatingOrb: React.FC<Props> = ({ color, size, position, animation }) => (
    <div
        className={`absolute rounded-full blur-3xl opacity-60 ${size} ${position} ${animation} theme-transition`}
        style={{ backgroundColor: color }}
    />
);
```

**`src/components/DynamicBackground.tsx`**
> Bigger orbs for the 800×600 window. The inner glass panel uses `flex-col` so children flow naturally from top to bottom.

```tsx
import React from 'react';
import { FloatingOrb } from './FloatingOrb';
import { getThemeColors } from '../utils/colors';

interface Props {
    percentage: number;
    children: React.ReactNode;
}

export const DynamicBackground: React.FC<Props> = ({ percentage, children }) => {
    const colors = getThemeColors(percentage);

    return (
        <div
            className="w-screen h-screen rounded-3xl shadow-2xl overflow-hidden relative flex items-center justify-center theme-transition"
            style={{ backgroundColor: colors.bg }}
        >
            <FloatingOrb
                color={colors.orb1}
                size="w-[28rem] h-[28rem]"
                position="top-[-15%] left-[-10%]"
                animation="animate-float-1"
            />
            <FloatingOrb
                color={colors.orb2}
                size="w-[32rem] h-[32rem]"
                position="bottom-[-20%] right-[-15%]"
                animation="animate-float-2"
            />

            <div className="absolute inset-4 backdrop-blur-xl bg-glass-bg border border-glass-border rounded-2xl z-10 flex flex-col overflow-hidden">
                {children}
            </div>
        </div>
    );
};
```

**`src/components/TitleBar.tsx`**
> Flex child (not absolute) with the ⚡ icon, shortcut hint, and close button. Uses `@tauri-apps/api` for Tauri v2 compatibility.

```tsx
import React from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';

export const TitleBar: React.FC = () => {
    const handleClose = async () => {
        await getCurrentWindow().hide();
    };

    return (
        <div
            data-tauri-drag-region
            className="shrink-0 flex items-center justify-between px-5 py-2.5"
        >
            <div data-tauri-drag-region className="flex items-center gap-2">
                <span className="text-base leading-none">⚡</span>
                <span
                    data-tauri-drag-region
                    className="text-[11px] font-semibold tracking-[0.15em] text-white/30 uppercase"
                >
                    Ion
                </span>
            </div>

            <div
                data-tauri-drag-region
                className="text-[11px] text-white/20 tracking-wide"
            >
                Ctrl+Shift+E
            </div>

            <button
                className="w-5 h-5 flex items-center justify-center rounded-full text-white/30 hover:text-white/80 hover:bg-white/10 transition-all duration-150 cursor-pointer border-none bg-transparent text-xs leading-none"
                onClick={handleClose}
                aria-label="Hide window"
            >
                ✕
            </button>
        </div>
    );
};
```

**`src/components/WeeklyLimitModal.tsx`**
```tsx
import React, { useState, useEffect, useRef } from 'react';

interface Props {
    onConfirm: (amount: number) => void;
    isEditing?: boolean;
}

export const WeeklyLimitModal: React.FC<Props> = ({ onConfirm, isEditing = false }) => {
    const [value, setValue] = useState("");
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const t = setTimeout(() => inputRef.current?.focus(), 100);
        return () => clearTimeout(t);
    }, []);

    const handleSubmit = () => {
        const num = parseFloat(value);
        if (num > 0) onConfirm(num);
    };

    return (
        <div className="flex flex-col items-center gap-4 w-full max-w-[260px] animate-fade-in">
            <div className="text-center">
                <div className="text-lg font-bold text-white tracking-tight">
                    {isEditing ? "Edit Weekly Budget" : "Set Weekly Budget"}
                </div>
                <div className="text-[11px] text-ion-dim/70 tracking-wide mt-1">
                    {isEditing ? "This will replace your current limit" : "How much can you spend this week?"}
                </div>
            </div>

            <input
                ref={inputRef}
                type="text"
                inputMode="decimal"
                className="w-full px-4 py-3 text-xl font-semibold text-center bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-ion-blue focus:bg-white/15 transition-all duration-200 placeholder:text-ion-placeholder tabular-nums"
                placeholder="200"
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/[^0-9.]/g, ""))}
                onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
            />

            <button
                className="w-full py-2.5 rounded-xl text-sm font-semibold text-black cursor-pointer border-none transition-all duration-200 hover:brightness-110 active:scale-[0.97]"
                style={{ backgroundColor: "#22c55e" }}
                onClick={handleSubmit}
            >
                {isEditing ? "Update" : "Start Week"}
            </button>
        </div>
    );
};
```

**`src/components/AllowanceBar.tsx`**
> Full-width bar with the percentage label beside it instead of floating far right.

```tsx
import React from 'react';
import { getThemeColors } from '../utils/colors';

interface Props {
    percentage: number;
    onEditLimit: () => void;
}

export const AllowanceBar: React.FC<Props> = ({ percentage, onEditLimit }) => {
    const clampedWidth = Math.min(percentage, 100);
    const { bar } = getThemeColors(percentage);

    return (
        <div className="shrink-0 w-full px-8">
            <div className="flex items-center gap-3">
                <div className="flex-1 h-2.5 bg-black/30 rounded-full overflow-hidden">
                    <div
                        className="h-full rounded-full transition-all duration-500 ease-out drop-shadow-lg theme-transition"
                        style={{
                            width: `${clampedWidth}%`,
                            backgroundColor: bar,
                        }}
                    />
                </div>
                <button
                    className="text-xs font-bold tabular-nums shrink-0 cursor-pointer bg-transparent border-none p-0 hover:opacity-70 transition-opacity duration-150 theme-transition"
                    style={{ color: bar }}
                    onClick={onEditLimit}
                    title="Edit weekly limit"
                >
                    {Math.round(percentage)}%
                </button>
            </div>
        </div>
    );
};
```

**`src/components/TallyDisplay.tsx`**
> **Horizontal 3-column layout** — Today biggest, Week medium, Month smallest — separated by vertical dividers.

```tsx
import React from 'react';
import { formatCurrency } from '../utils/formatters';

interface Props {
    today: number;
    week: number;
    month: number;
}

export const TallyDisplay: React.FC<Props> = ({ today, week, month }) => (
    <div className="shrink-0 flex items-start justify-between w-full px-8">
        <div className="flex-1 text-center">
            <div className="text-4xl font-extrabold text-white tabular-nums tracking-tighter leading-none drop-shadow-sm">
                {formatCurrency(today)}
            </div>
            <div className="text-[10px] text-ion-dim/80 tracking-[0.25em] mt-2 font-semibold uppercase">
                Today
            </div>
        </div>

        <div className="w-px h-10 bg-white/10 self-center mx-2" />

        <div className="flex-1 text-center">
            <div className="text-3xl font-semibold text-white/85 tabular-nums tracking-tighter leading-none">
                {formatCurrency(week)}
            </div>
            <div className="text-[10px] text-ion-dim/80 tracking-[0.25em] mt-2 font-semibold uppercase">
                This Week
            </div>
        </div>

        <div className="w-px h-10 bg-white/10 self-center mx-2" />

        <div className="flex-1 text-center">
            <div className="text-2xl font-medium text-white/65 tabular-nums tracking-tighter leading-none">
                {formatCurrency(month)}
            </div>
            <div className="text-[10px] text-ion-dim/60 tracking-[0.25em] mt-2 font-semibold uppercase">
                This Month
            </div>
        </div>
    </div>
);
```

**`src/components/InputBar.tsx`**
```tsx
import React, { useEffect, useRef } from 'react';

interface Props {
    value: string;
    onChange: (val: string) => void;
    onSubmit: () => void;
}

export const InputBar: React.FC<Props> = ({ value, onChange, onSubmit }) => {
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    return (
        <div className="shrink-0 w-full px-8">
            <input
                ref={inputRef}
                type="text"
                className="w-full px-5 py-3 text-base bg-white/10 border border-white/20 rounded-xl text-white outline-none focus:border-ion-blue focus:bg-white/15 transition-all duration-200 placeholder:text-ion-placeholder shadow-inner"
                placeholder="e.g. 4.50 coffee"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') onSubmit();
                }}
            />
        </div>
    );
};
```

**`src/components/RecentTransactions.tsx`** — **NEW**
> Shows the last 5 expenses with amount, description, and relative timestamp. Fills remaining vertical space.

```tsx
import React from 'react';
import { formatCurrency, formatTimestamp } from '../utils/formatters';
import type { Expense } from '../hooks/useExpenses';

interface Props {
    expenses: Expense[];
}

export const RecentTransactions: React.FC<Props> = ({ expenses }) => {
    if (expenses.length === 0) {
        return (
            <div className="flex-1 flex flex-col min-h-0 px-8">
                <div className="text-[10px] font-semibold tracking-[0.25em] text-ion-dim/40 uppercase mb-3">
                    Recent
                </div>
                <div className="flex-1 flex items-center justify-center">
                    <p className="text-ion-dim/30 text-sm">
                        No expenses yet — add one above ☝️
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 flex flex-col min-h-0 px-8">
            <div className="text-[10px] font-semibold tracking-[0.25em] text-ion-dim/40 uppercase mb-2">
                Recent
            </div>
            <div className="flex-1 overflow-y-auto custom-scroll space-y-px min-h-0">
                {expenses.map((expense) => (
                    <div
                        key={expense.id}
                        className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-white/5 transition-colors duration-150"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <span className="text-sm font-semibold text-white/90 tabular-nums shrink-0 w-16 text-right">
                                {formatCurrency(expense.amount)}
                            </span>
                            <span className="text-sm text-ion-dim/60 truncate">
                                {expense.description || '—'}
                            </span>
                        </div>
                        <span className="text-[11px] text-ion-dim/35 shrink-0 ml-3">
                            {formatTimestamp(expense.timestamp)}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};
```

**`src/components/UndoButton.tsx`**
```tsx
import React from 'react';

interface Props {
    onClick: () => void;
}

export const UndoButton: React.FC<Props> = ({ onClick }) => (
    <button
        className="bg-transparent border-none text-white/40 text-xs cursor-pointer px-4 py-1.5 rounded-lg hover:text-white hover:bg-white/10 transition-all duration-200 font-medium"
        onClick={onClick}
    >
        Undo ↩
    </button>
);
```

### Main App Wrapper

**`src/App.tsx`**
> Full flex-column layout: TitleBar → TallyDisplay → AllowanceBar → InputBar → RecentTransactions (fills remaining space) → UndoButton pinned to bottom.

```tsx
import React, { useState } from 'react';
import './index.css';
import { useExpenses } from './hooks/useExpenses';
import { DynamicBackground } from './components/DynamicBackground';
import { TitleBar } from './components/TitleBar';
import { WeeklyLimitModal } from './components/WeeklyLimitModal';
import { TallyDisplay } from './components/TallyDisplay';
import { AllowanceBar } from './components/AllowanceBar';
import { InputBar } from './components/InputBar';
import { UndoButton } from './components/UndoButton';
import { RecentTransactions } from './components/RecentTransactions';

const App: React.FC = () => {
    const {
        tally,
        needsLimit,
        percentage,
        inputValue,
        setInputValue,
        submitExpense,
        undoExpense,
        setLimit,
        recentExpenses,
    } = useExpenses();

    const [isEditingLimit, setIsEditingLimit] = useState(false);

    const handleSetLimit = async (amount: number) => {
        await setLimit(amount);
        setIsEditingLimit(false);
    };

    const showLimitModal = needsLimit || isEditingLimit;

    return (
        <DynamicBackground percentage={percentage}>
            <TitleBar />

            {showLimitModal ? (
                <div className="flex-1 flex items-center justify-center px-8">
                    <WeeklyLimitModal
                        onConfirm={handleSetLimit}
                        isEditing={isEditingLimit}
                    />
                </div>
            ) : (
                <div className="flex-1 flex flex-col gap-4 pb-5 overflow-hidden">
                    {/* ── Tallies ── */}
                    <TallyDisplay
                        today={tally.today}
                        week={tally.week}
                        month={tally.month}
                    />

                    {/* ── Allowance Bar ── */}
                    <AllowanceBar
                        percentage={percentage}
                        onEditLimit={() => setIsEditingLimit(true)}
                    />

                    {/* ── Input ── */}
                    <InputBar
                        value={inputValue}
                        onChange={setInputValue}
                        onSubmit={submitExpense}
                    />

                    {/* ── Recent Transactions (fills remaining space) ── */}
                    <RecentTransactions expenses={recentExpenses} />

                    {/* ── Undo pinned to bottom ── */}
                    <div className="shrink-0 flex justify-end px-8">
                        <UndoButton onClick={undoExpense} />
                    </div>
                </div>
            )}
        </DynamicBackground>
    );
};

export default App;
```

---

## Phase 5: Tauri Configuration

**`src-tauri/tauri.conf.json`**
> Window dimensions set to **800×600** for a substantial, usable layout.

```json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "ion",
  "version": "0.1.0",
  "identifier": "com.io.tracker",
  "build": {
    "beforeDevCommand": "pnpm dev",
    "devUrl": "http://localhost:1420",
    "beforeBuildCommand": "pnpm build",
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "title": "Ion",
        "width": 800,
        "height": 600,
        "resizable": false,
        "fullscreen": false,
        "decorations": false,
        "transparent": true,
        "alwaysOnTop": true,
        "skipTaskbar": true,
        "visible": false
      }
    ],
    "security": {
      "csp": null
    }
  },
  "bundle": {
    "active": true,
    "targets": "all",
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ]
  }
}
```

**`src-tauri/capabilities/default.json`** (Required for Tauri v2 permissions)
> Includes permissions for the global shortcut plugin.

```json
{
  "$schema": "../gen/schemas/desktop-schema.json",
  "identifier": "default",
  "description": "Capability for the main window",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "global-shortcut:allow-register",
    "global-shortcut:allow-is-registered",
    "global-shortcut:allow-unregister"
  ]
}
```

---

## Execution

Run the development environment:
```bash
pnpm tauri dev
```

> **macOS Note:** The first time you press `Ctrl+Shift+E`, macOS may prompt you to grant Accessibility permissions to Ion. This is a one-time OS-level requirement for global shortcuts. On Windows and Linux, it works immediately.