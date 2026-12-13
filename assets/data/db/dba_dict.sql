-- Lab 18: a user's tables, to be discovered through the data dictionary (original sample data)
CREATE TABLE SUPPLIER (SNUM CHAR(2) PRIMARY KEY, SNAME VARCHAR2(10), CITY VARCHAR2(10));
INSERT INTO SUPPLIER VALUES ('S1','Hamid','Lahore');
INSERT INTO SUPPLIER VALUES ('S2','Javed','Karachi');
CREATE TABLE PRODUCT (PNUM CHAR(2) PRIMARY KEY, PNAME VARCHAR2(10), PRICE NUMBER(7,2));
INSERT INTO PRODUCT VALUES ('P1','Nut',0.25);
INSERT INTO PRODUCT VALUES ('P2','Bolt',0.40);
CREATE TABLE SP (SNUM CHAR(2) REFERENCES SUPPLIER(SNUM), PNUM CHAR(2) REFERENCES PRODUCT(PNUM), PRIMARY KEY (SNUM, PNUM));
INSERT INTO SP VALUES ('S1','P1');
INSERT INTO SP VALUES ('S1','P2');
INSERT INTO SP VALUES ('S2','P2');
CREATE TABLE ORD (ONUM NUMBER(5) PRIMARY KEY, SNUM CHAR(2), PNUM CHAR(2), QTY NUMBER(4), FOREIGN KEY (SNUM, PNUM) REFERENCES SP(SNUM, PNUM));
INSERT INTO ORD VALUES (50001,'S1','P1',500);
INSERT INTO ORD VALUES (50002,'S2','P2',250);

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
