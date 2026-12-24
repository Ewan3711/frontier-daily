<?xml version="1.0" encoding="utf-8"?>
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="utf-8" indent="yes"/>
  <xsl:template match="/rss">
    <html lang="zh-CN">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title><xsl:value-of select="channel/title"/> · RSS 订阅</title>
        <style type="text/css">
          :root { --green: #165e3a; --green-deep: #0d3d25; --ink: #1f2a24; --muted: #63736a; --line: #e4ebe6; --bg: #f6f8f6; }
          * { box-sizing: border-box; }
          body { margin: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Microsoft YaHei", "PingFang SC", "Segoe UI", sans-serif; line-height: 1.65; }
          header { background: linear-gradient(135deg, var(--green-deep), var(--green)); color: #fff; padding: 34px 20px 30px; }
          .wrap { max-width: 860px; margin: 0 auto; }
          .brand { display: flex; align-items: center; gap: 12px; }
          .badge { width: 40px; height: 40px; border-radius: 12px; background: rgba(255,255,255,.16); display: inline-flex; align-items: center; justify-content: center; font-size: 20px; font-weight: 700; }
          h1 { margin: 0; font-size: 24px; letter-spacing: .5px; }
          .sub { margin: 8px 0 0; color: rgba(255,255,255,.8); font-size: 14px; }
          .meta { margin-top: 16px; display: flex; flex-wrap: wrap; gap: 10px; font-size: 12px; }
          .meta span { background: rgba(255,255,255,.14); padding: 4px 10px; border-radius: 999px; }
          .bar { max-width: 860px; margin: 20px auto 0; padding: 0 20px; display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 13px; color: var(--muted); }
          .bar a { color: var(--green); text-decoration: none; font-weight: 600; white-space: nowrap; }
          main { max-width: 860px; margin: 12px auto 60px; padding: 0 20px; }
          article { background: #fff; border: 1px solid var(--line); border-radius: 14px; padding: 20px 22px; margin-bottom: 14px; }
          .top { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 8px; }
          .cat { font-size: 12px; font-weight: 600; color: var(--green); background: #e8f3ec; padding: 3px 10px; border-radius: 999px; }
          .date { font-size: 12px; color: var(--muted); }
          h2 { margin: 0 0 8px; font-size: 17px; line-height: 1.45; }
          h2 a { color: var(--ink); text-decoration: none; }
          h2 a:hover { color: var(--green); }
          p { margin: 0; font-size: 14px; color: #39473f; }
          .more { display: inline-block; margin-top: 10px; font-size: 12px; color: var(--green); text-decoration: none; font-weight: 600; }
          footer { text-align: center; color: var(--muted); font-size: 12px; padding: 0 20px 40px; }
        </style>
      </head>
      <body>
        <header>
          <div class="wrap">
            <div class="brand">
              <span class="badge">前</span>
              <h1><xsl:value-of select="channel/title"/></h1>
            </div>
            <p class="sub"><xsl:value-of select="channel/description"/> · <xsl:value-of select="channel/language"/></p>
            <div class="meta">
              <span>RSS 2.0 订阅源</span>
              <span>共 <xsl:value-of select="count(channel/item)"/> 条精选</span>
              <span>每日更新</span>
            </div>
          </div>
        </header>
        <div class="bar">
          <span>此为 RSS 订阅源，可将地址复制到 Feedly / Inoreader 等阅读器订阅</span>
          <a href="./">返回门户首页</a>
        </div>
        <main>
          <xsl:for-each select="channel/item">
            <article>
              <div class="top">
                <span class="cat">
                  <xsl:choose>
                    <xsl:when test="category='ai'">人工智能</xsl:when>
                    <xsl:when test="category='embodied'">具身智能</xsl:when>
                    <xsl:when test="category='cv'">计算机视觉</xsl:when>
                    <xsl:when test="category='smart_agri'">智慧农业</xsl:when>
                    <xsl:when test="category='agri_tech'">农业科技</xsl:when>
                    <xsl:when test="category='opensource'">开源项目</xsl:when>
                    <xsl:otherwise><xsl:value-of select="category"/></xsl:otherwise>
                  </xsl:choose>
                </span>
                <span class="date"><xsl:value-of select="pubDate"/></span>
              </div>
              <h2><a href="{link}" target="_blank" rel="noopener noreferrer"><xsl:value-of select="title"/></a></h2>
              <p><xsl:value-of select="description"/></p>
              <a class="more" href="{link}" target="_blank" rel="noopener noreferrer">阅读原文 →</a>
            </article>
          </xsl:for-each>
        </main>
        <footer><xsl:value-of select="channel/title"/> · 由本地每日 06:30 任务自动生成</footer>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
