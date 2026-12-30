-- 范围ID或“全部” → 仍未裁定的陈述
SELECT 记录ID,主体ID,属性码,范围ID,目标ID,字面值,主据ID FROM 末项
WHERE 动作='待核' AND (:q='全部' OR 范围ID=:q) ORDER BY 记录ID;
