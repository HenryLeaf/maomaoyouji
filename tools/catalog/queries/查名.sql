-- 名称、别称或对象ID → 现名及撤销依据
SELECT DISTINCT c.对象ID,c.检索名,c.现行名,c.身份,s.文件路径,p.行号
FROM 称呼 c JOIN 来源 s ON s.来源ID=c.最新依据 JOIN 定位 p USING(来源ID)
WHERE c.检索名=:q OR c.对象ID=:q ORDER BY 1,2;
