/* DB Lab 16: normalising the case study's data from one wide table into related tables */
(function () {
  const { table, side } = SQ;
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "un", label: "Unnormalised" }, { id: "1nf", label: "1NF" }, { id: "split", label: "2NF / 3NF" }, { id: "erd", label: "Model" }],
    legend: [["c", "Repeated or multi-valued data"], ["p", "Key"]],
    build() {
      const S = [];
      const U = [["1", "Ayesha", "Software", "Java, Databases", "101 Hospital records"], ["2", "Bilal", "Software", "Java", "101 Hospital records"], ["3", "Hina", "Hardware", "Networking", "102 Factory network"], ["4", "Omar", "Support", "Databases", "101 Hospital records"]];
      S.push({ stage: "un", title: "All the facts in one table", text: "Skills are a list in one cell, and department and project names repeat on every row: change a project name and you must change it everywhere.", view: table(["EmpID", "Name", "Department", "Skills", "Project"], U, { cell: (i, j) => j === 3 && U[i][3].includes(",") ? "chg" : j === 4 ? "hit" : "" }) });
      const F = [];
      U.forEach(r => r[3].split(", ").forEach(sk => F.push([r[0], r[1], r[2], sk, r[4]])));
      S.push({ stage: "1nf", title: "First normal form: one value per cell", text: "Each skill gets its own row. Now every cell is atomic, but Name, Department and Project are repeated even more.", view: table(["EmpID", "Name", "Department", "Skill", "Project"], F, { cell: (i, j) => j === 1 || j === 2 ? "chg" : "" }) });
      S.push({ stage: "split", title: "Second and third normal form: one fact, one place", text: "Facts about an employee go in Employee, facts about a department in Department, and the many-to-many links (employee–skill, project–employee) get their own tables keyed by both IDs.", view: side(table(["EmpID", "Name", "DeptID"], [[1, "Ayesha", 1], [2, "Bilal", 1], [3, "Hina", 2], [4, "Omar", 3]], { title: "Employee", cell: (i, j) => j === 0 ? "hit" : "" }), table(["DeptID", "DeptName"], [[1, "Software"], [2, "Hardware"], [3, "Support"]], { title: "Department", cell: (i, j) => j === 0 ? "hit" : "" }), table(["EmpID", "SkillID"], [[1, 1], [1, 3], [2, 1], [3, 2], [4, 3]], { title: "EmployeeSkill" }), table(["ProjectID", "EmpID"], [[101, 1], [101, 2], [101, 4], [102, 3]], { title: "ProjectMember" })) });
      const ent = [["Department", 20, 20], ["Employee", 200, 20], ["Skill", 400, 20], ["Project", 200, 130]];
      let s = ent.map(([n, x, y]) => `<g class="fx-box p"><rect x="${x}" y="${y}" width="130" height="40" rx="8"/><text x="${x + 65}" y="${y + 20}" class="fx-bt" style="font-weight:700">${n}</text></g>`).join("");
      s += `<path d="M150 40H200M330 40H400M265 60V130" class="pf-ptr"/><text x="160" y="32" class="fc-y">1</text><text x="190" y="32" class="fc-y">N</text><text x="342" y="32" class="fc-y">N</text><text x="388" y="32" class="fc-y">N</text><text x="272" y="80" class="fc-y" style="text-anchor:start">N</text><text x="272" y="124" class="fc-y" style="text-anchor:start">N</text>`;
      S.push({ stage: "erd", title: "The logical data model", text: "Department–Employee is one-to-many; Employee–Skill and Employee–Project are many-to-many (implemented by EmployeeSkill and ProjectMember). Every manager is an employee, so Department.ManagerID and Project.ManagerID point to Employee.", view: FX.svg(560, 190, s, 560) });
      return S;
    }
  });
})();
