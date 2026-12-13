/* DB Lab 07: an ER diagram built up entity by entity */
(function () {
  StepLab.mount(document.getElementById("walk"), {
    stages: [{ id: "ent", label: "Entities" }, { id: "rel", label: "Relationships" }, { id: "tab", label: "To tables" }],
    legend: [["p", "Entity just added"], ["k", "Relationship"]],
    build() {
      const E = [["Customers", 20, 30, ["CustomerID (PK)", "CustomerName", "Country"]], ["Orders", 250, 30, ["OrderID (PK)", "CustomerID (FK)", "ShipperID (FK)"]], ["Shippers", 480, 30, ["ShipperID (PK)", "ShipperName"]]];
      const draw = (ne, nr) => {
        let s = "";
        E.slice(0, ne).forEach(([n, x, y, at], i) => { s += `<g class="fx-box ${i === ne - 1 && nr === 0 ? "p on fx-flash" : ""}"><rect x="${x}" y="${y}" width="150" height="${30 + at.length * 18}" rx="8"/><text x="${x + 75}" y="${y + 16}" class="fx-bt" style="font-weight:700">${n}</text>${at.map((a, k) => `<text x="${x + 10}" y="${y + 38 + k * 18}" class="fx-ip" style="text-anchor:start">${a}</text>`).join("")}</g>`; });
        const R = [[170, 250, "places", "1", "N"], [400, 480, "ships", "N", "1"]];
        R.slice(0, nr).forEach(([x1, x2, lab, a, b], i) => { const d = `M${x1} 70H${x2}`; s += i === nr - 1 ? FX.draw(d, "pf-ptr", .1) : `<path d="${d}" class="pf-ptr"/>`; s += `<path d="M${(x1 + x2) / 2} 52 l18 18 l-18 18 l-18 -18z" class="fc-d"/><text x="${(x1 + x2) / 2}" y="70" class="fc-t" style="font-size:9.5px">${lab}</text><text x="${x1 + 8}" y="62" class="fc-y">${a}</text><text x="${x2 - 12}" y="62" class="fc-y">${b}</text>`; });
        return FX.svg(650, 130, s, 650);
      };
      const S = [];
      E.forEach((e, i) => S.push({ stage: "ent", title: `Entity: ${e[0]}`, text: i === 0 ? "An entity is a thing the business keeps data about; its attributes become columns and one attribute is the primary key." : `Add ${e[0]} with its attributes and key.`, view: draw(i + 1, 0) }));
      S.push({ stage: "rel", title: "Customers places Orders: 1 to N", text: "One customer can place many orders, but each order belongs to exactly one customer.", view: draw(3, 1) });
      S.push({ stage: "rel", title: "Shippers ships Orders: 1 to N", text: "Each order is shipped by one shipper; a shipper ships many orders.", view: draw(3, 2) });
      S.push({ stage: "tab", title: "Turning the diagram into tables", text: "In a one-to-many relationship, the “many” side gets a foreign key to the “one” side: Orders.CustomerID and Orders.ShipperID. A many-to-many relationship would need a table of its own.", view: draw(3, 2) + `<pre class="v-code sql-mini">CREATE TABLE Orders (OrderID INT PRIMARY KEY,\n  CustomerID INT REFERENCES Customers(CustomerID),\n  ShipperID INT REFERENCES Shippers(ShipperID));</pre>` });
      return S;
    }
  });
})();
