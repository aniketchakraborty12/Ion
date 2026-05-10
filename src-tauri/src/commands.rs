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