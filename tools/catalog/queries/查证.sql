-- 记录ID → 主据及全部补证
SELECT 记录ID,用途,类别,文件路径,行号,原文锚点 FROM 引证
WHERE 记录ID=:q ORDER BY 用途='主据' DESC,来源ID;
