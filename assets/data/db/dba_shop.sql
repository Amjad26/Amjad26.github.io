-- Labs 12 to 15: a checkout program, text and date functions, and a simple report (original sample data).
-- CHAR columns are stored blank-padded, as Oracle stores them, so RTRIM matters.
CREATE TABLE PRODUCT (PID CHAR(5) PRIMARY KEY, DESCRIPTION CHAR(25), PRICE NUMBER(10,2));
INSERT INTO PRODUCT VALUES ('111','LED Monitor              ',149.99);
INSERT INTO PRODUCT VALUES ('222','Keyboard                 ',19.99);
INSERT INTO PRODUCT VALUES ('333','Mouse                    ',9.49);
INSERT INTO PRODUCT VALUES ('444','Laptop                   ',899.00);
INSERT INTO PRODUCT VALUES ('555','Webcam                   ',39.95);
CREATE TABLE TRANS (TNUM NUMBER, TDATE DATE, PID CHAR(5), QTY NUMBER(3));
CREATE TABLE COUNTER (MAXNUM NUMBER(5));
INSERT INTO COUNTER VALUES (1000);
CREATE TABLE STUDENT (SSN CHAR(9), LASTNAME CHAR(10), FIRSTNAME CHAR(10), MIDDLE CHAR(10), PHONE CHAR(10));
INSERT INTO STUDENT VALUES ('111111111','Khan      ','Ayesha    ','Noor      ','0421112222');
INSERT INTO STUDENT VALUES ('222222222','Malik     ','Usman     ','Tariq     ','0513334444');
INSERT INTO STUDENT VALUES ('333333333','Chaudhry  ','Hamza     ','Ali       ','0215556666');
CREATE TABLE CUSTOMER (SSN CHAR(9), LASTNAME CHAR(30), FIRSTNAME CHAR(30), MIDDLE CHAR(30), PHONE CHAR(10));
CREATE TABLE BOOKS (BOOKNUM CHAR(3), TITLE VARCHAR2(30), CHECKOUT DATE);
INSERT INTO BOOKS VALUES ('998','Oracle SQL Basics','2026-11-02 10:00:00');
INSERT INTO BOOKS VALUES ('999','Database Design','2026-11-20 16:30:00');
CREATE TABLE CLIENTS (CNAME VARCHAR2(20), STATE CHAR(2), ACCOUNT VARCHAR2(10), AMOUNT NUMBER(7));
INSERT INTO CLIENTS VALUES ('Indus Traders','SD','Regular',1430);
INSERT INTO CLIENTS VALUES ('Ravi Textiles','PB','Premium',2500);
INSERT INTO CLIENTS VALUES ('Chenab Mills','PB','Premium',990);
INSERT INTO CLIENTS VALUES ('Clifton Motors','SD','Premium',4500);
INSERT INTO CLIENTS VALUES ('Lahore Steel','PB','Regular',10000);

-- Oracle helpers: the DUAL table and the data dictionary views USER_TABLES, USER_TAB_COLUMNS, USER_CONSTRAINTS, USER_CONS_COLUMNS
CREATE TABLE DUAL (DUMMY CHAR(1));
INSERT INTO DUAL VALUES ('X');
CREATE VIEW USER_TABLES AS
  SELECT upper(name) AS TABLE_NAME FROM sqlite_master
  WHERE type = 'table' AND name NOT LIKE 'sqlite%' AND name <> 'DUAL';
CREATE VIEW USER_TAB_COLUMNS AS
  SELECT upper(m.name) AS TABLE_NAME, upper(c.name) AS COLUMN_NAME,
         CASE WHEN instr(c.type, '(') > 0 THEN upper(substr(c.type, 1, instr(c.type, '(') - 1)) ELSE upper(c.type) END AS DATA_TYPE,
         CASE WHEN c."notnull" = 1 OR c.pk > 0 THEN 'N' ELSE 'Y' END AS NULLABLE, c.cid + 1 AS COLUMN_ID
  FROM sqlite_master m, pragma_table_info(m.name) c
  WHERE m.type = 'table' AND m.name NOT LIKE 'sqlite%' AND m.name <> 'DUAL';
CREATE VIEW USER_CONSTRAINTS AS
  SELECT 'LAB' AS OWNER, 'PK_' || upper(m.name) AS CONSTRAINT_NAME, 'P' AS CONSTRAINT_TYPE, upper(m.name) AS TABLE_NAME, NULL AS R_OWNER, NULL AS R_CONSTRAINT_NAME
  FROM sqlite_master m WHERE m.type = 'table' AND EXISTS (SELECT 1 FROM pragma_table_info(m.name) c WHERE c.pk > 0)
  UNION ALL
  SELECT DISTINCT 'LAB', 'FK_' || upper(m.name) || '_' || f.id, 'R', upper(m.name), 'LAB', 'PK_' || upper(f."table")
  FROM sqlite_master m, pragma_foreign_key_list(m.name) f WHERE m.type = 'table'
  UNION ALL
  SELECT 'LAB', 'NN_' || upper(m.name) || '_' || upper(c.name), 'C', upper(m.name), NULL, NULL
  FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' AND c."notnull" = 1 AND c.pk = 0;
CREATE VIEW USER_CONS_COLUMNS AS
  SELECT 'LAB' AS OWNER, 'PK_' || upper(m.name) AS CONSTRAINT_NAME, upper(m.name) AS TABLE_NAME, upper(c.name) AS COLUMN_NAME, c.pk AS POSITION
  FROM sqlite_master m, pragma_table_info(m.name) c WHERE m.type = 'table' AND c.pk > 0
  UNION ALL
  SELECT 'LAB', 'FK_' || upper(m.name) || '_' || f.id, upper(m.name), upper(f."from"), f.seq + 1
  FROM sqlite_master m, pragma_foreign_key_list(m.name) f WHERE m.type = 'table';
