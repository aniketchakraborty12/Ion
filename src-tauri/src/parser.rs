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