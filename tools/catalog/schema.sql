-- GPT-04 v1. 仅七张表由 CSV 维护。空格子输入为 NULL。
PRAGMA foreign_keys = ON;
PRAGMA user_version = 1;

CREATE TABLE 类型 (
  类型码 TEXT PRIMARY KEY,
  名称 TEXT NOT NULL UNIQUE
) STRICT;

CREATE TABLE 对象 (
  对象ID TEXT PRIMARY KEY,
  类型码 TEXT NOT NULL REFERENCES 类型
) STRICT;

CREATE TABLE 属性 (
  属性码 TEXT PRIMARY KEY,
  名称 TEXT NOT NULL UNIQUE,
  主体类型 TEXT REFERENCES 类型,
  值型 TEXT NOT NULL CHECK (值型 IN ('引用','文本','整数','实数','布尔')),
  目标类型 TEXT REFERENCES 类型,
  基数 TEXT NOT NULL CHECK (基数 IN ('单','多')),
  单位 TEXT,
  CHECK (目标类型 IS NULL OR 值型='引用'),
  CHECK (单位 IS NULL OR 值型 IN ('整数','实数')),
  CHECK (属性码<>'name' OR (值型='文本' AND 基数='单' AND 主体类型 IS NULL))
) STRICT;

CREATE TABLE 范围 (
  范围ID TEXT PRIMARY KEY,
  层次 TEXT NOT NULL,
  视角对象 TEXT REFERENCES 对象,
  情境 TEXT NOT NULL
) STRICT;

CREATE TABLE 来源 (
  来源ID TEXT PRIMARY KEY,
  类别 TEXT NOT NULL,
  文件路径 TEXT NOT NULL,
  原文锚点 TEXT NOT NULL,
  行指纹 TEXT NOT NULL CHECK(length(行指纹)=64),
  UNIQUE (文件路径,原文锚点)
) STRICT;

CREATE TABLE 陈述 (
  记录ID TEXT PRIMARY KEY,
  主体ID TEXT NOT NULL REFERENCES 对象,
  属性码 TEXT NOT NULL REFERENCES 属性,
  范围ID TEXT NOT NULL REFERENCES 范围,
  动作 TEXT NOT NULL CHECK (动作 IN ('确认','撤回','待核')),
  目标ID TEXT REFERENCES 对象,
  字面值 ANY,
  前项ID TEXT UNIQUE REFERENCES 陈述,
  主据ID TEXT NOT NULL REFERENCES 来源,
  CHECK ((属性码='name')=(范围ID='catalog')),
  CHECK (动作<>'待核' OR 前项ID IS NULL),
  CHECK (CASE WHEN 动作='撤回' THEN
          前项ID IS NOT NULL AND 目标ID IS NULL AND 字面值 IS NULL
         ELSE (目标ID IS NULL)<>(字面值 IS NULL) END)
) STRICT;

CREATE TABLE 补证 (
  记录ID TEXT REFERENCES 陈述,
  来源ID TEXT REFERENCES 来源,
  用途 TEXT NOT NULL,
  PRIMARY KEY (记录ID,来源ID)
) STRICT;

CREATE INDEX 对象分类 ON 对象(类型码);
CREATE INDEX 按主体 ON 陈述(主体ID,属性码,范围ID);
CREATE INDEX 按目标 ON 陈述(目标ID,属性码) WHERE 目标ID IS NOT NULL;
CREATE INDEX 按值 ON 陈述(属性码,字面值,主体ID);
CREATE INDEX 按主据 ON 陈述(主据ID);
CREATE INDEX 按补证 ON 补证(来源ID);

-- 以下为按次派生的数据，禁止另建同名 CSV。
CREATE TABLE 定位 (来源ID TEXT PRIMARY KEY REFERENCES 来源, 行号 INTEGER NOT NULL) STRICT;
CREATE TABLE 作品组 (
  代号 TEXT PRIMARY KEY, 组状态 TEXT NOT NULL, 依据 TEXT NOT NULL,
  适用说明 TEXT NOT NULL, 依赖待核 INTEGER NOT NULL
) STRICT;
CREATE TABLE 稿件 (
  路径 TEXT PRIMARY KEY, 代号 TEXT NOT NULL REFERENCES 作品组, 稿名 TEXT NOT NULL
) STRICT;
CREATE INDEX 按稿名 ON 稿件(稿名);
CREATE INDEX 按组 ON 稿件(代号);
CREATE TABLE 版本依赖 (
  代号 TEXT REFERENCES 作品组, 上游文件 TEXT, 核对指纹 TEXT NOT NULL,
  处理 TEXT NOT NULL, 关联范围 TEXT NOT NULL,
  PRIMARY KEY (代号,上游文件)
) STRICT;
CREATE INDEX 按上游 ON 版本依赖(上游文件,代号);

CREATE VIEW 末项 AS
SELECT f.* FROM 陈述 f
WHERE NOT EXISTS (SELECT 1 FROM 陈述 n WHERE n.前项ID=f.记录ID);

CREATE VIEW 名称沿革 AS
SELECT f.主体ID AS 对象ID,f.字面值 AS 检索名,f.记录ID AS 名称记录,
       n.字面值 AS 现行名,CASE WHEN n.动作='撤回' THEN '已撤销'
         WHEN n.记录ID=f.记录ID THEN '现名' ELSE '曾用名' END AS 身份,
       n.主据ID AS 最新依据
FROM 陈述 f JOIN 末项 n ON n.主体ID=f.主体ID AND n.属性码='name'
WHERE f.属性码='name' AND f.动作='确认';

CREATE VIEW 在册对象 AS
SELECT o.对象ID,o.类型码,t.名称 AS 类型,n.字面值 AS 登记名
FROM 对象 o JOIN 类型 t USING(类型码)
JOIN 末项 n ON n.主体ID=o.对象ID AND n.属性码='name' AND n.动作='确认';

CREATE VIEW 引证 AS
SELECT c.记录ID,c.用途,s.来源ID,s.类别,s.文件路径,p.行号,s.原文锚点
FROM (SELECT 记录ID,主据ID AS 来源ID,'主据' AS 用途 FROM 陈述
      UNION ALL SELECT 记录ID,来源ID,用途 FROM 补证) c
JOIN 来源 s USING(来源ID) JOIN 定位 p USING(来源ID);

-- 只纳入两端仍在册的陈述。层次和视角始终随结果返回。
CREATE VIEW 分域事实 AS
SELECT f.记录ID,f.范围ID,r.层次,r.视角对象,r.情境,
       f.主体ID,s.登记名 AS 主体,f.属性码,a.名称 AS 属性,f.目标ID,
       coalesce(t.登记名,f.字面值) AS 值,a.单位,f.主据ID
FROM 末项 f JOIN 属性 a USING(属性码) JOIN 范围 r USING(范围ID)
JOIN 在册对象 s ON s.对象ID=f.主体ID
LEFT JOIN 在册对象 t ON t.对象ID=f.目标ID
WHERE f.动作='确认' AND f.属性码<>'name'
  AND (f.目标ID IS NULL OR t.对象ID IS NOT NULL)
  AND (r.视角对象 IS NULL OR r.视角对象 IN (SELECT 对象ID FROM 在册对象));

CREATE VIEW 世界事实 AS SELECT * FROM 分域事实 WHERE 范围ID='world';
CREATE VIEW 正片规则 AS SELECT * FROM 分域事实 WHERE 范围ID='film';

CREATE VIEW 涉旧引用 AS
SELECT f.记录ID,f.主体ID,f.属性码,f.目标ID,f.范围ID,f.主据ID
FROM 末项 f WHERE f.动作='确认' AND f.属性码<>'name'
  AND NOT EXISTS (SELECT 1 FROM 分域事实 v WHERE v.记录ID=f.记录ID);

CREATE VIEW 作品接续 AS
SELECT g.代号,m.稿名,m.路径,g.组状态,g.适用说明,g.依据,g.依赖待核
FROM 稿件 m JOIN 作品组 g USING(代号);

-- 留版是自身指纹。只沿台账里的下游边递归，按起点、终点去重。
CREATE VIEW 下游影响 AS
WITH RECURSIVE 链(上游文件,下游代号) AS (
  SELECT 上游文件,代号 FROM 版本依赖 WHERE 处理<>'留版'
  UNION
  SELECT l.上游文件,d.代号 FROM 链 l JOIN 稿件 m ON m.代号=l.下游代号
    JOIN 版本依赖 d ON d.上游文件=m.路径 AND d.处理<>'留版'
)
SELECT * FROM 链;

CREATE VIEW 称呼 AS
SELECT 对象ID,检索名,现行名,身份,最新依据 FROM 名称沿革
UNION ALL
SELECT 主体ID,值,主体,'别称',主据ID FROM 世界事实 WHERE 属性码='alias';

CREATE VIEW 查找键 AS
SELECT 对象ID,对象ID AS 关键词 FROM 对象
UNION ALL SELECT 对象ID,检索名 FROM 称呼;

CREATE TABLE 开篇入口 (路径 TEXT PRIMARY KEY REFERENCES 稿件, 行号 INTEGER NOT NULL) STRICT;
