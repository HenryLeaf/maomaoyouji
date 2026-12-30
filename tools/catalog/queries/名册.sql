-- 类型名称、类型码或“全部” → 在册对象，含传说和历史素材
SELECT 对象ID,类型,登记名 FROM 在册对象
WHERE :q='全部' OR 类型=:q OR 类型码=:q ORDER BY 对象ID;
