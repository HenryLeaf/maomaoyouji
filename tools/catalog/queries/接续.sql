-- 组代号、稿名片段或完整路径 → 组状态及适用边界
SELECT 代号,稿名,组状态,适用说明,依赖待核,路径 FROM 作品接续
WHERE 代号=:q OR instr(稿名,:q)>0 OR 路径=:q
ORDER BY 代号,路径;
