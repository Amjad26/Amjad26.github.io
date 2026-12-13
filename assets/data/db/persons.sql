CREATE TABLE Persons (PersonID INT NOT NULL PRIMARY KEY, LastName VARCHAR(255) NOT NULL, FirstName VARCHAR(255), Age INT CHECK (Age >= 18), City VARCHAR(255) DEFAULT 'Lahore');
INSERT INTO Persons VALUES (1, 'Khan', 'Ayesha', 30, 'Lahore'), (2, 'Ahmed', 'Bilal', 25, 'Karachi'), (3, 'Raza', 'Hamza', 41, 'Multan');
CREATE TABLE Orders (OrderID INT NOT NULL PRIMARY KEY, OrderNumber INT NOT NULL, PersonID INT REFERENCES Persons(PersonID));
INSERT INTO Orders VALUES (1, 77895, 3), (2, 44678, 3), (3, 22456, 2), (4, 24562, 1);
