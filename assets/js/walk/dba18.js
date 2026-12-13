/* DBA Lab 18: rebuild a user's design from the data dictionary */
(function () {
  const { table, sql } = SQ;
  const TB = [["SUPPLIER"], ["PRODUCT"], ["SP"], ["ORD"]];
  const CO = [["ORD", "PK_ORD", "P", ""], ["ORD", "FK_ORD_0", "R", "PK_SP"], ["PRODUCT", "PK_PRODUCT", "P", ""], ["SP", "PK_SP", "P", ""], ["SP", "FK_SP_0", "R", "PK_PRODUCT"], ["SP", "FK_SP_1", "R", "PK_SUPPLIER"], ["SUPPLIER", "PK_SUPPLIER", "P", ""]];
  const CC = [["PK_SP", "SP", "SNUM", 1], ["PK_SP", "SP", "PNUM", 2], ["FK_ORD_0", "ORD", "SNUM", 1], ["FK_ORD_0", "ORD", "PNUM", 2]];
  const POS = { SUPPLIER: [10, 20], SP: [215, 20], PRODUCT: [420, 20], ORD: [215, 130] };
  const KEYS = { SUPPLIER: "SNUM", SP: "SNUM, PNUM", PRODUCT: "PNUM", ORD: "ONUM" };
  function diagram(n, links) {
    let s = "";
    links.forEach(([a, b]) => { const [x1, y1] = POS[a], [x2, y2] = POS[b]; s += `<path d="M${x1 + 65} ${y1 + 25}L${x2 + 65} ${y2 + 25}" class="pf-ptr"/>`; });
    Object.keys(POS).slice(0, n).forEach(t => { const [x, y] = POS[t]; s += `<g class="fx-box p"><rect x="${x}" y="${y}" width="130" height="50" rx="8"/><text x="${x + 65}" y="${y + 20}" class="fx-bt">${t}</text><text x="${x + 65}" y="${y + 38}" class="fx-bt" style="font-size:10px">PK ${KEYS[t]}</text></g>`; });
    return FX.svg(560, 190, s, 560);
  }
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "tab", label: "USER_TABLES" }, { id: "con", label: "USER_CONSTRAINTS" }, { id: "col", label: "USER_CONS_COLUMNS" }],
    legend: [["k", "Row being read"]],
    fields: [],
    build() {
      const S = [], order = ["SUPPLIER", "SP", "PRODUCT", "ORD"];
      S.push({ stage: "tab", title: "Which tables does the user have?", text: "USER_TABLES lists every table you own.", view: sql("select table_name from user_tables;") + table(["TABLE_NAME"], TB) + diagram(4, []) });
      const links = [];
      CO.filter(r => r[2] === "R").forEach(r => {
        const parent = r[3].replace("PK_", ""); links.push([r[0], parent]);
        S.push({ stage: "con", title: `${r[1]}: ${r[0]} refers to ${parent}`, text: `Type R is a foreign key; R_CONSTRAINT_NAME ${r[3]} is the primary key it points to, which belongs to ${parent}.`,
          view: sql("select table_name, constraint_name, constraint_type, r_constraint_name\n  from user_constraints where constraint_type in ('P', 'R');") + table(["TABLE_NAME", "CONSTRAINT_NAME", "TYPE", "R_CONSTRAINT_NAME"], CO, { row: i => CO[i] === r ? "cur" : "" }) + diagram(4, links.slice()) });
      });
      S.push({ stage: "col", title: "Which columns make up each key?", text: "PK_SP has two columns, so SP's key is SNUM + PNUM, and ORD's foreign key FK_ORD_0 is the same two columns: an order is for a supplier-product pair that exists in SP.",
        view: sql("select constraint_name, table_name, column_name, position from user_cons_columns;") + table(["CONSTRAINT_NAME", "TABLE_NAME", "COLUMN_NAME", "POSITION"], CC) + diagram(4, links) });
      return S;
    }
  });
})();
