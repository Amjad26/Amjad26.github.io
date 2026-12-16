CREATE TABLE Customers (CustomerID INT PRIMARY KEY, CustomerName VARCHAR(60), ContactName VARCHAR(50), Address VARCHAR(80), City VARCHAR(30), PostalCode VARCHAR(12), Country VARCHAR(30));
CREATE TABLE Orders (OrderID INT PRIMARY KEY, CustomerID INT, EmployeeID INT, OrderDate DATE, ShipperID INT);
CREATE TABLE Employees (EmployeeID INT PRIMARY KEY, LastName VARCHAR(30), FirstName VARCHAR(30));
INSERT INTO Customers VALUES (1, 'Alfreds Futterkiste', 'Maria Anders', 'Obere Str. 57', 'Berlin', '12209', 'Germany'), (2, 'Ana Trujillo Emparedados y helados', 'Ana Trujillo', 'Avda. de la Constitución 2222', 'México D.F.', '05021', 'Mexico'), (3, 'Antonio Moreno Taquería', 'Antonio Moreno', 'Mataderos 2312', 'México D.F.', '05023', 'Mexico');
INSERT INTO Orders VALUES (10308, 2, 7, '1996-09-18', 3), (10309, 37, 3, '1996-09-19', 1), (10310, 77, 8, '1996-09-20', 2);
INSERT INTO Employees VALUES (3, 'Leverling', 'Janet'), (7, 'King', 'Robert'), (8, 'Callahan', 'Laura'), (9, 'Dodsworth', 'Anne');
