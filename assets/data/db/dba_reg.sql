-- Labs 10, 11 and 17: a small registration database (original sample data). Grades are grade points, 0 to 4.
CREATE TABLE STUDENTS (SNUM CHAR(3) PRIMARY KEY, SNAME VARCHAR2(10), MAJOR VARCHAR2(4), STANDING VARCHAR2(10), STATUS VARCHAR2(10), GPA NUMBER(3,2));
INSERT INTO STUDENTS VALUES ('101','Ali','IS','Junior','Active',NULL);
INSERT INTO STUDENTS VALUES ('102','Benish',NULL,'Freshman','Active',NULL);
INSERT INTO STUDENTS VALUES ('103','Fahad','FIN','Senior','Probation',NULL);
INSERT INTO STUDENTS VALUES ('104','Dua','IS','Junior','Active',NULL);
INSERT INTO STUDENTS VALUES ('105','Ehsan','MKT','Sophomore','Probation',NULL);
INSERT INTO STUDENTS VALUES ('106','Hira','IS','Freshman','Active',NULL);
CREATE TABLE COURSES (CNUM CHAR(5) PRIMARY KEY, TITLE VARCHAR2(15), STATUS VARCHAR2(10), NUMSTU NUMBER(3));
INSERT INTO COURSES VALUES ('IS300','Intro to IS','Active',NULL);
INSERT INTO COURSES VALUES ('IS301','Business Comm','Active',NULL);
INSERT INTO COURSES VALUES ('IS310','Statistics','Active',NULL);
INSERT INTO COURSES VALUES ('IS380','Database','Active',NULL);
INSERT INTO COURSES VALUES ('IS385','Systems','Cancelled',NULL);
INSERT INTO COURSES VALUES ('IS445','Telecomm','Active',NULL);
CREATE TABLE ENROLLMENTS (SNUM CHAR(3) REFERENCES STUDENTS(SNUM), CNUM CHAR(5) REFERENCES COURSES(CNUM), SEMESTER CHAR(4), GRADE VARCHAR2(2), PRIMARY KEY (SNUM, CNUM));
INSERT INTO ENROLLMENTS VALUES ('101','IS300','Fa25','4');
INSERT INTO ENROLLMENTS VALUES ('102','IS300','Fa25','4');
INSERT INTO ENROLLMENTS VALUES ('103','IS300','Fa25','2');
INSERT INTO ENROLLMENTS VALUES ('104','IS300','Fa25','3');
INSERT INTO ENROLLMENTS VALUES ('101','IS380','Fa25','3');
INSERT INTO ENROLLMENTS VALUES ('102','IS380','Fa25','4');
INSERT INTO ENROLLMENTS VALUES ('103','IS385','Fa25','1');
INSERT INTO ENROLLMENTS VALUES ('105','IS301','Fa25','2');
INSERT INTO ENROLLMENTS VALUES ('101','IS310','Sp26',NULL);
INSERT INTO ENROLLMENTS VALUES ('102','IS301','Sp26',NULL);
INSERT INTO ENROLLMENTS VALUES ('104','IS310','Sp26',NULL);
CREATE TABLE ENG (SNUM CHAR(3), SNAME VARCHAR2(10));
INSERT INTO ENG VALUES ('101','Ali');
INSERT INTO ENG VALUES ('102','Benish');
INSERT INTO ENG VALUES ('103','Fahad');
CREATE TABLE MGT (SNUM CHAR(3), SNAME VARCHAR2(10));
INSERT INTO MGT VALUES ('102','Benish');
INSERT INTO MGT VALUES ('202','Bilal');
INSERT INTO MGT VALUES ('203','Kiran');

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
