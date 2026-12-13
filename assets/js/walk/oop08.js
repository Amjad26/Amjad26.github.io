/* OOP Lab 08: a friend function reaching private data */
(function () {
  const { obj, row, recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "who", label: "Who has access" }, { id: "transfer", label: "Transfer" }, { id: "block", label: "Not a friend" }],
    legend: [["on", "Line running now"], ["p", "Value that changed"]],
    fields: [{ id: "amt", label: "Amount to transfer", value: "15000", type: "number", width: "8rem" }],
    build(v) {
      const amt = +v.amt;
      if (!(amt >= 0)) throw new Error("Use an amount of 0 or more.");
      const code = ["class BankAccount {", "    double balance;                  // private", "public:", "    BankAccount(double b) : balance(b) {}", "    friend void transfer(BankAccount& from, BankAccount& to, double amt);", "};", "void transfer(BankAccount& from, BankAccount& to, double amt) {", "    if (amt > from.balance) { cout << \"Failed\" << endl; return; }", "    from.balance -= amt;", "    to.balance += amt;", "}", "int main() {", "    BankAccount a(50000), b(12000);", `    transfer(a, b, ${amt});`, "    a.balance = 0;                    // ✗", "}"];
      const R = recorder(code); let A = 50000, B = 12000;
      const acc = (ha, hb) => [{ title: "Objects", html: row([obj("a", [["balance", A, "priv" + (ha ? " hot" : "")]]), obj("b", [["balance", B, "priv" + (hb ? " hot" : "")]])]) }];
      const table = { title: "Access to balance", html: `<table class="v-tbl"><tr><th>Code</th><th>Can use balance?</th></tr><tr><td>BankAccount's own functions</td><td>yes</td></tr><tr class="on"><td>transfer() (declared friend)</td><td>yes</td></tr><tr><td>main() and everything else</td><td>no</td></tr></table>` };
      R.add("who", 5, "The class names transfer() as a friend", "Friendship is granted by the class itself. transfer() is still an ordinary function, not a member.", [table]);
      R.add("transfer", 13, "Two accounts are created", "balance is private in both.", acc());
      if (amt > A) {
        R.add("transfer", 8, "The friend reads from.balance and refuses", `It can read the private balance (${A}), sees the amount is too large and stops.`, acc(), "Failed\n");
      } else {
        R.add("transfer", 8, "The friend checks from.balance", `It reads a's private balance (${A}) directly, which is only allowed because it is a friend.`, acc());
        A -= amt;
        R.add("transfer", 9, `from.balance -= ${amt}`, "It changes the private member of the first object…", acc(1, 0));
        B += amt;
        R.add("transfer", 10, `to.balance += ${amt}`, "…and of the second. A friend can work on two objects of the class at once, which a member function of one object cannot do as naturally.", acc(0, 1));
      }
      R.add("block", 15, "main() is not a friend", "This line does not compile. Friend access is given to named functions and classes only.", [{ title: "Compiler", html: obj("error", [["", "'double BankAccount::balance' is private within this context", "bad"]], { cls: "err" }) }]);
      return R.steps;
    }
  });
})();
