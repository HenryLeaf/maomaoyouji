-- 名称或对象ID → 引用此对象的在册或涉旧记录
SELECT f.目标ID,f.记录ID,coalesce(o.登记名,f.主体ID) AS 引用方,a.名称 AS 关系,
       f.范围ID,CASE WHEN h.记录ID IS NULL THEN '在册' ELSE '涉旧' END AS 引用状态,
       s.文件路径,p.行号
FROM 末项 f JOIN 属性 a USING(属性码) LEFT JOIN 在册对象 o ON o.对象ID=f.主体ID
LEFT JOIN 涉旧引用 h USING(记录ID)
JOIN 来源 s ON s.来源ID=f.主据ID JOIN 定位 p USING(来源ID)
WHERE f.目标ID IN (SELECT 对象ID FROM 查找键 WHERE 关键词=:q) AND f.动作='确认'
ORDER BY f.目标ID,f.记录ID;
