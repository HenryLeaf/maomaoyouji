-- 项目名或对象ID → 正片主线、开篇稿次和限制
SELECT f.值 AS 主线,w.代号,w.稿名,w.组状态,w.适用说明,w.依赖待核,w.路径
FROM 正片规则 f CROSS JOIN 开篇入口 e JOIN 作品接续 w ON w.路径=e.路径
WHERE f.属性码='main'
  AND f.主体ID IN (SELECT 对象ID FROM 查找键 WHERE 关键词=:q)
ORDER BY f.主体ID,w.路径;
