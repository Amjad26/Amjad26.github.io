CREATE TABLE Employee_Test (Emp_ID INTEGER PRIMARY KEY AUTOINCREMENT, Emp_name VARCHAR(100), Emp_Sal DECIMAL(10,2));
INSERT INTO Employee_Test (Emp_name, Emp_Sal) VALUES ('Anees', 1000), ('Rick', 1200), ('John', 1100), ('Stephen', 1300), ('Maria', 1400);
CREATE TABLE Employee_Test_Audit (Emp_ID INT, Emp_name VARCHAR(100), Emp_Sal DECIMAL(10,2), Audit_Action VARCHAR(100), Audit_Timestamp DATETIME);
