CREATE TABLE Customers (CustomerID INTEGER PRIMARY KEY, CustomerName VARCHAR(60), ContactName VARCHAR(50), Address VARCHAR(80), City VARCHAR(30), PostalCode VARCHAR(12), Country VARCHAR(30));
INSERT INTO Customers VALUES
 (1, 'Indus Traders', 'Ayesha Khan', '12 Mall Road', 'Lahore', '54000', 'Pakistan'),
 (2, 'Casa Verde', 'Lucia Ramos', 'Av. Reforma 210', 'Mexico City', '06600', 'Mexico'),
 (3, 'Sol y Mar', 'Diego Flores', 'Calle 5 de Mayo 18', 'Mexico City', '06000', 'Mexico'),
 (4, 'Thames Books', 'Oliver Grant', '45 Baker Street', 'London', 'NW1 6XE', 'UK'),
 (5, 'Nordic Goods', 'Ingrid Berg', 'Storgatan 9', 'Stockholm', '111 51', 'Sweden'),
 (6, 'Berlin Bakery', 'Hans Becker', 'Friedrichstr. 77', 'Berlin', '10117', 'Germany'),
 (7, 'Alpine Foods', 'Anna Huber', 'Bahnhofstr. 3', 'Bern', '3011', 'Switzerland'),
 (8, 'Karachi Spice', 'Bilal Ahmed', '7 Clifton Block 4', 'Karachi', '75600', 'Pakistan'),
 (9, 'Harbour Cafe', 'Emily Clarke', '3 Quay Lane', 'London', 'E14 5AB', 'UK'),
 (10, 'Rio Market', 'Paulo Souza', 'Rua das Flores 55', 'Rio de Janeiro', '20031', 'Brazil'),
 (11, 'Oslo Fisk', 'Lars Olsen', 'Kaigata 12', 'Oslo', '0150', 'Norway'),
 (12, 'Paris Gourmet', 'Claire Martin', '8 Rue Cler', 'Paris', '75007', 'France');
CREATE TABLE Shippers (ShipperID INTEGER PRIMARY KEY, ShipperName VARCHAR(40), Phone VARCHAR(20));
INSERT INTO Shippers VALUES (1, 'Speedy Express', '042-111-2233'), (2, 'United Package', '021-444-5566'), (3, 'Federal Shipping', '051-777-8899');
CREATE TABLE Categories (CategoryID INTEGER PRIMARY KEY, CategoryName VARCHAR(30), Description VARCHAR(80));
INSERT INTO Categories VALUES (1, 'Beverages', 'Tea, coffee and soft drinks'), (2, 'Condiments', 'Sauces, spices and spreads'), (3, 'Confections', 'Sweets and baked goods'), (4, 'Dairy', 'Cheese, milk and butter');
CREATE TABLE Products (ProductID INTEGER PRIMARY KEY, ProductName VARCHAR(40), SupplierID INT, CategoryID INT, Unit VARCHAR(30), Price DECIMAL(10,2), Discontinued INT DEFAULT 0);
INSERT INTO Products VALUES
 (1, 'Green Tea', 1, 1, '20 bags', 18.00, 0), (2, 'Mango Juice', 1, 1, '12 bottles', 19.00, 0), (3, 'Chilli Sauce', 2, 2, '12 jars', 10.00, 0),
 (4, 'Garam Masala', 2, 2, '48 packs', 22.00, 0), (5, 'Butter Cookies', 3, 3, '10 boxes', 21.35, 1), (6, 'Dark Chocolate', 3, 3, '24 bars', 25.00, 0),
 (7, 'Cheddar Cheese', 4, 4, '1 kg', 30.00, 0), (8, 'Fresh Cream', 4, 4, '12 cartons', 12.50, 0), (9, 'Coffee Beans', 1, 1, '1 kg', 46.00, 0), (10, 'Honey', 2, 2, '6 jars', 40.00, 1);
CREATE TABLE Orders (OrderID INTEGER PRIMARY KEY, CustomerID INT, EmployeeID INT, OrderDate DATE, ShipperID INT);
INSERT INTO Orders VALUES
 (10248, 4, 5, '2026-07-04', 3), (10249, 8, 6, '2026-07-05', 1), (10250, 1, 4, '2026-07-08', 2), (10251, 9, 3, '2026-07-08', 1),
 (10252, 2, 4, '2026-07-09', 2), (10253, 1, 3, '2026-07-10', 2), (10254, 6, 5, '2026-07-11', 2), (10255, 5, 9, '2026-07-12', 3), (10256, 99, 3, '2026-07-15', 2);
CREATE TABLE OrderDetails (OrderDetailID INTEGER PRIMARY KEY, OrderID INT, ProductID INT, Quantity INT);
INSERT INTO OrderDetails VALUES (1, 10248, 7, 12), (2, 10248, 3, 10), (3, 10249, 4, 9), (4, 10249, 9, 40), (5, 10250, 1, 10), (6, 10250, 6, 35),
 (7, 10251, 2, 6), (8, 10252, 9, 15), (9, 10253, 8, 20), (10, 10254, 5, 15), (11, 10255, 1, 20), (12, 10255, 7, 3);
