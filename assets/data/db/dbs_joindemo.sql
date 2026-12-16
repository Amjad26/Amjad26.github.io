CREATE TABLE Employees (emp_id INT PRIMARY KEY, emp_name VARCHAR(50), department_id INT, salary DECIMAL(10,2), manager_id INT);
CREATE TABLE Departments (dept_id INT PRIMARY KEY, dept_name VARCHAR(50));
CREATE TABLE SalaryGrades (grade_id INT PRIMARY KEY, grade_name VARCHAR(20), min_salary DECIMAL(10,2), max_salary DECIMAL(10,2));
INSERT INTO Departments VALUES (1, 'HR'), (2, 'IT'), (3, 'Finance'), (4, 'Marketing'), (5, 'Operations');
INSERT INTO Employees VALUES (101, 'John Doe', 1, 50000, NULL), (102, 'Jane Smith', 2, 65000, 101), (103, 'Mike Johnson', 2, 70000, 101), (104, 'Sarah Wilson', 3, 55000, 102), (105, 'Tom Brown', 4, 60000, 103), (106, 'Emily Davis', NULL, 48000, 102), (107, 'Robert Lee', 5, 75000, 101);
INSERT INTO SalaryGrades VALUES (1, 'Grade A', 0, 50000), (2, 'Grade B', 50001, 70000), (3, 'Grade C', 70001, 100000);
