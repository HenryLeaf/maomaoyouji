-- 名称或对象ID → 登记名的变更链
WITH RECURSIVE 链(记录ID,步) AS (
  SELECT 记录ID,1 FROM 陈述 WHERE 属性码='name' AND 前项ID IS NULL
    AND 主体ID IN (SELECT 对象ID FROM 查找键 WHERE 关键词=:q)
  UNION ALL
  SELECT f.记录ID,c.步+1 FROM 陈述 f JOIN 链 c ON f.前项ID=c.记录ID
)
SELECT 主体ID,步,动作,字面值 AS 登记名,前项ID,记录ID,主据ID
FROM 链 JOIN 陈述 USING(记录ID) ORDER BY 主体ID,步;
