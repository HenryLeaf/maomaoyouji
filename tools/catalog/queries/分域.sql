-- 名称或对象ID → 分开显示各层次的有效记录
SELECT 主体ID,主体,范围ID,层次,视角对象,情境,属性,值,单位,记录ID
FROM 分域事实 WHERE 主体ID IN (SELECT 对象ID FROM 查找键 WHERE 关键词=:q)
ORDER BY 主体ID,范围ID,记录ID;
