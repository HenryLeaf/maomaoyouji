-- 州名或对象ID → 已登记所在州的对象
SELECT f.目标ID AS 州ID,f.值 AS 州,f.主体ID,o.类型,f.主体,f.记录ID
FROM 世界事实 f JOIN 在册对象 o ON o.对象ID=f.主体ID
WHERE f.属性码='inProvince' AND f.目标ID IN
    (SELECT 对象ID FROM 查找键 WHERE 关键词=:q)
ORDER BY f.目标ID,f.主体ID;
