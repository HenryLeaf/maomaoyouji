-- 名称或对象ID → 仅查世界设定
SELECT 主体ID,主体,属性,值,单位,记录ID FROM 世界事实
WHERE 主体ID IN (SELECT 对象ID FROM 查找键 WHERE 关键词=:q)
ORDER BY 主体ID,记录ID;
