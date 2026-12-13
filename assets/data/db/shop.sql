CREATE TABLE Customer (Id INTEGER PRIMARY KEY, FirstName VARCHAR(40), LastName VARCHAR(40), City VARCHAR(40), Country VARCHAR(40), Phone VARCHAR(20));
INSERT INTO Customer VALUES (1, 'Ayesha', 'Khan', 'Lahore', 'Pakistan', '042-1234567'), (2, 'Lucia', 'Ramos', 'Mexico City', 'Mexico', '55-5551234'),
 (3, 'Oliver', 'Grant', 'London', 'UK', '020-79460000'), (4, 'Hans', 'Becker', 'Berlin', 'Germany', '030-1234567'), (5, 'Bilal', 'Ahmed', 'Karachi', 'Pakistan', '021-7654321');
CREATE TABLE [Order] (Id INTEGER PRIMARY KEY, OrderDate DATETIME, OrderNumber VARCHAR(10), CustomerId INT, TotalAmount DECIMAL(12,2));
INSERT INTO [Order] VALUES (1, '2026-07-04 10:15:00', '542378', 3, 440.00), (2, '2026-07-05 09:30:00', '542379', 1, 1863.40), (3, '2026-07-08 14:00:00', '542380', 4, 1813.00),
 (4, '2026-07-08 16:45:00', '542381', 1, 670.80), (5, '2026-07-09 11:20:00', '542382', 2, 3730.00);
CREATE TABLE Product (Id INTEGER PRIMARY KEY, ProductName VARCHAR(50), UnitPrice DECIMAL(12,2), Package VARCHAR(30), IsDiscontinued INT DEFAULT 0);
INSERT INTO Product VALUES (1, 'Green Tea', 18.00, '10 boxes x 20 bags', 0), (2, 'Mango Juice', 19.00, '24 x 12 oz bottles', 0), (3, 'Chilli Sauce', 10.00, '12 x 550 ml', 0),
 (4, 'Garam Masala', 22.00, '48 x 6 oz jars', 0), (5, 'Dark Chocolate', 25.00, '24 bars', 0), (6, 'Cheddar Cheese', 34.80, '1 kg pkg', 0);
CREATE TABLE OrderItem (Id INTEGER PRIMARY KEY, OrderId INT, ProductId INT, UnitPrice DECIMAL(12,2), Quantity INT);
INSERT INTO OrderItem VALUES (1, 1, 6, 34.80, 10), (2, 1, 3, 10.00, 9), (3, 2, 4, 22.00, 40), (4, 2, 1, 18.00, 35), (5, 2, 5, 25.00, 15),
 (6, 3, 2, 19.00, 30), (7, 3, 6, 34.80, 35), (8, 4, 3, 10.00, 30), (9, 4, 1, 18.00, 20), (10, 5, 5, 25.00, 100), (11, 5, 4, 22.00, 56);
