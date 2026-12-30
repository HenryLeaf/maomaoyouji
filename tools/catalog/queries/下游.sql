-- 作品组代号或上游文件完整路径 → 直接和间接下游
SELECT d.上游文件,d.下游代号,
  CASE WHEN EXISTS (SELECT 1 FROM 版本依赖 v WHERE v.代号=d.下游代号
    AND v.上游文件=d.上游文件 AND v.处理<>'留版') THEN '直接' ELSE '间接' END AS 关系,
  g.组状态,g.依赖待核
FROM 下游影响 d JOIN 作品组 g ON g.代号=d.下游代号
WHERE d.上游文件=:q OR d.上游文件 IN (SELECT 路径 FROM 稿件 WHERE 代号=:q)
ORDER BY d.上游文件,d.下游代号;
