// Lab 11 Step 11: budget documents
db.budget.insertMany([
  { _id: 0, allowedRoles: ["Marketing"], comment: "For marketing team", yearlyBudget: 15000 },
  { _id: 1, allowedRoles: ["Sales"], comment: "For sales team", yearlyBudget: 17000 },
  { _id: 2, allowedRoles: ["Operations"], comment: "For operations team", yearlyBudget: 19000 }
])
