-- 组状态或“全部” → 稿件组、适用范围、依赖待核
SELECT 代号,组状态,适用说明,依赖待核 FROM 作品组
WHERE 组状态=:q OR :q='全部' ORDER BY 代号;
