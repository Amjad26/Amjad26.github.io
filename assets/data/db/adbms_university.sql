-- Lab 1 SQL refresher: the relational version of the university data
CREATE TABLE department (
  dept_id INT PRIMARY KEY,
  dept_name VARCHAR(50)
);
CREATE TABLE student (
  student_id INT PRIMARY KEY,
  name VARCHAR(50),
  cgpa DECIMAL(3,2),
  dept_id INT,
  FOREIGN KEY (dept_id) REFERENCES department(dept_id)
);
INSERT INTO department VALUES (1, 'Computer Science'), (2, 'Software Engineering');
INSERT INTO student VALUES (101, 'Ali Raza', 3.45, 1),
  (102, 'Hina Malik', 3.80, 2),
  (103, 'Usman Ali', 2.90, 1);
CREATE TABLE author (
  author_id INT PRIMARY KEY,
  name VARCHAR(50),
  country VARCHAR(30)
);
CREATE TABLE book (
  book_id INT PRIMARY KEY,
  title VARCHAR(80),
  price INT,
  author_id INT REFERENCES author(author_id)
);
INSERT INTO author VALUES (1, 'Thomas Connolly', 'UK'), (2, 'Abraham Silberschatz', 'USA'), (3, 'Mark Allen Weiss', 'USA');
INSERT INTO book VALUES (1, 'Database Systems', 5000, 1),
  (2, 'Business Database Systems', 1800, 1),
  (3, 'Operating System Concepts', 4500, 2),
  (4, 'Database System Concepts', 5200, 2),
  (5, 'Data Structures and Algorithm Analysis', 3000, 3),
  (6, 'Data Structures in Java', 1500, 3);
