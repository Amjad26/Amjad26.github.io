-- Sample school database for the Data Science labs (SQLite).
CREATE TABLE departments (
  dept_id   INTEGER PRIMARY KEY,
  dept_name TEXT NOT NULL
);
CREATE TABLE students (
  id      INTEGER PRIMARY KEY,
  name    TEXT NOT NULL,
  city    TEXT,
  dept_id INTEGER REFERENCES departments(dept_id),
  marks   INTEGER
);
CREATE TABLE monthly_sales (
  dept     TEXT,
  month_no INTEGER,
  month    TEXT,
  sales    INTEGER
);
INSERT INTO departments VALUES (10, 'CS'), (20, 'Maths'), (30, 'Physics');
INSERT INTO students VALUES
  (1, 'Ali',    'Lahore',     10, 72),
  (2, 'Sara',   'Karachi',    20, 91),
  (3, 'Usman',  'Lahore',     10, 55),
  (4, 'Hina',   'Multan',     NULL, 84),
  (5, 'Bilal',  'Karachi',    20, 68),
  (6, 'Ayesha', 'Lahore',     10, 77),
  (7, 'Zain',   'Islamabad',  30, 63),
  (8, 'Fatima', 'Multan',     20, 88);
INSERT INTO monthly_sales VALUES
  ('CS', 1, 'Jan', 5), ('CS', 2, 'Feb', 3), ('CS', 3, 'Mar', 4),
  ('EE', 1, 'Jan', 2), ('EE', 2, 'Feb', 6), ('EE', 3, 'Mar', 1);
