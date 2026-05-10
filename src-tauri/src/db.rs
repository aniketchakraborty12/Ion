use rusqlite::{Connection, Result, params};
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
        params![amount, description],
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