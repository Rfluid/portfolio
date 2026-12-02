//! A dummy Rust source file to test text previews.

fn main() {
    let who = std::env::args().nth(1).unwrap_or_else(|| "world".into());
    println!("hello, {who}!");
}
