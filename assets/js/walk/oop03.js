/* OOP Lab 03: encapsulation, a private balance changed only through public member functions */
(function () {
  const { obj, recorder } = Trace;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "make", label: "Create" }, { id: "use", label: "Use the methods" }, { id: "block", label: "Private access" }],
    legend: [["on", "Line running now"], ["p", "Member that changed"]],
    fields: [{ id: "d", label: "Deposit", value: "5000", type: "number", width: "7rem" }, { id: "w1", label: "First withdrawal", value: "1200", type: "number", width: "7rem" }, { id: "w2", label: "Second withdrawal", value: "9000", type: "number", width: "7rem" }],
    build(v) {
      const d = +v.d, w1 = +v.w1, w2 = +v.w2;
      if (![d, w1, w2].every(x => x >= 0)) throw new Error("Use amounts of 0 or more.");
      const code = ["class BankAccount {", "private:", "    float balance = 0;", "public:", "    void Deposit(float amt) { balance += amt; }", "    void Withdraw(float amt) {", "        if (amt <= balance) balance -= amt;", "        else cout << \"Insufficient funds\" << endl;", "    }", "    float CheckBalance() const { return balance; }", "};", "int main() {", "    BankAccount acc;", `    acc.Deposit(${d});`, `    acc.Withdraw(${w1});`, `    acc.Withdraw(${w2});`, "    cout << acc.CheckBalance() << endl;", "    acc.balance = 1000000;   // ✗", "}"];
      const R = recorder(code); let bal = 0;
      const o = (hot, cls = "") => [{ title: "Object acc", html: obj("acc : BankAccount", [["balance", bal, "priv" + (hot ? " hot" : "")], ["Deposit()", "", "pub"], ["Withdraw()", "", "pub"], ["CheckBalance() const", "", "pub"]], { cls }) }];
      R.add("make", 13, "Create the object acc", "The object holds its own <b>balance</b>. It is <b>private</b>: only the class's own member functions may use it.", o(1, "on"));
      bal += d;
      R.add("use", 5, `Deposit(${d}): balance = ${bal}`, "A public member function is the only door to the private data.", o(1));
      if (w1 <= bal) { bal -= w1; R.add("use", 7, `Withdraw(${w1}): balance = ${bal}`, "The function checks the rule (enough money) before it changes anything.", o(1)); }
      else R.add("use", 8, `Withdraw(${w1}) is refused`, "The check fails, so balance stays as it is.", o(0), "Insufficient funds\n");
      if (w2 <= bal) { bal -= w2; R.add("use", 7, `Withdraw(${w2}): balance = ${bal}`, "Enough money, so the withdrawal goes through.", o(1)); }
      else R.add("use", 8, `Withdraw(${w2}) is refused`, `Only ${bal} is available. Because nobody outside the class can touch balance, it can never become negative.`, o(0), "Insufficient funds\n");
      R.add("use", [10, 17], "CheckBalance() const reads the balance", "<b>const</b> after the parameter list promises not to change the object; the compiler rejects any assignment inside it.", o(0), `${bal}\n`);
      R.add("block", 18, "main() tries to change balance directly", "This line does not compile: main() is not a member of the class. Encapsulation is enforced by the compiler, before the program ever runs.",
        [{ title: "Compiler", html: obj("error", [["", "'float BankAccount::balance' is private within this context", "bad"]], { cls: "err" }) }]);
      return R.steps;
    }
  });
})();
