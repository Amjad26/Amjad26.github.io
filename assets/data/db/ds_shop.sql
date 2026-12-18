-- Sample online shop database for the Data Science labs (SQLite).
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  name        TEXT NOT NULL,
  city        TEXT,
  joined      TEXT
);
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  category   TEXT,
  price      REAL
);
CREATE TABLE orders (
  order_id    INTEGER PRIMARY KEY,
  customer_id INTEGER REFERENCES customers(customer_id),
  order_date  TEXT,
  status      TEXT
);
CREATE TABLE order_items (
  order_id   INTEGER REFERENCES orders(order_id),
  product_id INTEGER REFERENCES products(product_id),
  qty        INTEGER
);
INSERT INTO customers VALUES
  (1, 'Ali Khan',     'Lahore',    '2025-01-14'),
  (2, 'Sara Ahmed',   'Karachi',   '2025-02-03'),
  (3, 'Usman Tariq',  'Lahore',    '2025-03-22'),
  (4, 'Hina Malik',   'Multan',    '2025-04-09'),
  (5, 'Bilal Raza',   'Karachi',   '2025-05-30'),
  (6, 'Ayesha Noor',  'Islamabad', '2025-06-18');
INSERT INTO products VALUES
  (1, 'Notebook',      'Stationery', 120),
  (2, 'Gel pen pack',  'Stationery', 250),
  (3, 'Backpack',      'Bags',       2400),
  (4, 'Water bottle',  'Kitchen',    650),
  (5, 'Desk lamp',     'Electronics',1800),
  (6, 'USB drive',     'Electronics', 900),
  (7, 'Lunch box',     'Kitchen',    700);
INSERT INTO orders VALUES
  (101, 1, '2025-07-02', 'delivered'),
  (102, 2, '2025-07-05', 'delivered'),
  (103, 1, '2025-07-19', 'delivered'),
  (104, 3, '2025-08-01', 'cancelled'),
  (105, 4, '2025-08-11', 'delivered'),
  (106, 2, '2025-08-23', 'shipped'),
  (107, 5, '2025-09-04', 'delivered'),
  (108, 1, '2025-09-15', 'shipped'),
  (109, 4, '2025-09-28', 'delivered'),
  (110, 2, '2025-10-06', 'delivered');
INSERT INTO order_items VALUES
  (101, 1, 5), (101, 2, 2),
  (102, 3, 1),
  (103, 6, 2), (103, 1, 3),
  (104, 5, 1),
  (105, 4, 2), (105, 7, 1),
  (106, 5, 1), (106, 6, 1),
  (107, 2, 4),
  (108, 3, 1), (108, 4, 1),
  (109, 1, 10),
  (110, 7, 2), (110, 2, 1);
