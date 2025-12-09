import * as cheerio from 'cheerio';
import { getDatabase, newsItems, players } from '@fplapp/database';
import { eq, and, ilike, gte } from 'drizzle-orm';
// Note: In production, use a proper NLP library like 'natural' or 'compromise'

const USER_AGENT = 'FPL-App/1.0 (Contact: support@fplapp.com)';

interface NewsArticle {
  title: string;
  summary: string;
  url: string;
  source: string;
  publishedAt: Date;
  category: string;
  playersAffected: string[];
  teamsAffected: string[];
  sentiment: 'positive' | 'negative' | 'neutral';
  reliability: number;
}

// Keywords for classification
const INJURY_KEYWORDS = ['injury', 'injured', 'hamstring', 'knee', 'ankle', 'groin', 'muscle', 'strain', 'sprain', 'surgery', 'operation', 'scan', 'sideline', 'miss', 'doubt', 'fitness'];
const TRANSFER_KEYWORDS = ['transfer', 'signing', 'deal', 'move', 'bid', 'offer', 'fee', 'contract', 'loan'];
const SUSPENSION_KEYWORDS = ['suspend', 'ban', 'red card', 'yellow card', 'miss'];
const LINEUP_KEYWORDS = ['lineup', 'starting', 'bench', 'rest', 'rotate', 'start'];
const POSITIVE_KEYWORDS = ['return', 'recover', 'fit', 'available', 'train', 'ready', 'back'];
const NEGATIVE_KEYWORDS = ['out', 'miss', 'doubt', 'injury', 'injured', 'sidelined', 'problem'];

/**
 * Main news scraper entry point
 */
export async function runNewsScraper(sources: string[] = ['bbc', 'skysports', 'guardian']): Promise<void> {
  console.log(`Fetching news from: ${sources.join(', ')}`);
  
  const allArticles: NewsArticle[] = [];
  
  for (const source of sources) {
    try {
      let articles: NewsArticle[] = [];
      
      switch (source) {
        case 'bbc':
          articles = await scrapeBBC();
          break;
        case 'skysports':
          articles = await scrapeSkySports();
          break;
        case 'guardian':
          articles = await scrapeGuardian();
          break;
        case 'athletic':
          articles = await scrapeAthletic();
          break;
        default:
          console.log(`Unknown source: ${source}`);
      }
      
      allArticles.push(...articles);
    } catch (error) {
      console.error(`Error scraping ${source}:`, error);
    }
  }
  
  console.log(`Total articles collected: ${allArticles.length}`);
  
  // Process and store articles
  await processAndStoreArticles(allArticles);
}

/**
 * Scrape BBC Sport Football
 */
async function scrapeBBC(): Promise<NewsArticle[]> {
  console.log('Scraping BBC Sport...');
  
  const articles: NewsArticle[] = [];
  const url = 'https://www.bbc.com/sport/football/premier-league';
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });
    
    if (!response.ok) {
      throw new Error(`BBC fetch failed: ${response.status}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    // BBC uses various article structures
    $('article, [data-testid="promo"]').each((_, el) => {
      const $el = $(el);
      
      const title = $el.find('h3, [data-testid="headline"]').first().text().trim();
      const summary = $el.find('p, [data-testid="summary"]').first().text().trim();
      const link = $el.find('a').first().attr('href');
      
      if (title && isPremierLeagueRelated(title + ' ' + summary)) {
        articles.push({
          title,
          summary,
          url: link?.startsWith('http') ? link : `https://www.bbc.com${link}`,
          source: 'bbc',
          publishedAt: new Date(),
          category: classifyArticle(title + ' ' + summary),
          playersAffected: extractPlayerNames(title + ' ' + summary),
          teamsAffected: extractTeamNames(title + ' ' + summary),
          sentiment: analyzeSentiment(title + ' ' + summary),
          reliability: 0.9, // BBC is highly reliable
        });
      }
    });
  } catch (error) {
    console.error('Error scraping BBC:', error);
  }
  
  return articles;
}

/**
 * Scrape Sky Sports Football
 */
async function scrapeSkySports(): Promise<NewsArticle[]> {
  console.log('Scraping Sky Sports...');
  
  const articles: NewsArticle[] = [];
  const url = 'https://www.skysports.com/premier-league-news';
  
  try {
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
    });
    
    if (!response.ok) {
      throw new Error(`Sky Sports fetch failed: ${response.status}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    $('.news-list__item, .sdc-site-tile').each((_, el) => {
      const $el = $(el);
      
      const title = $el.find('.news-list__headline, .sdc-site-tile__headline').text().trim();
      const summary = $el.find('.news-list__snippet, .sdc-site-tile__body').text().trim();
      const link = $el.find('a').first().attr('href');
      
      if (title && isPremierLeagueRelated(title + ' ' + summary)) {
        articles.push({
          title,
          summary,
          url: link?.startsWith('http') ? link : `https://www.skysports.com${link}`,
          source: 'skysports',
          publishedAt: new Date(),
          category: classifyArticle(title + ' ' + summary),
          playersAffected: extractPlayerNames(title + ' ' + summary),
          teamsAffected: extractTeamNames(title + ' ' + summary),
          sentiment: analyzeSentiment(title + ' ' + summary),
          reliability: 0.85,
        });
      }
    });
  } catch (error) {
    console.error('Error scraping Sky Sports:', error);
  }
  
  return articles;
}

/**
 * Scrape The Guardian Football
 */
async function scrapeGuardian(): Promise<NewsArticle[]> {
  console.log('Scraping The Guardian...');
  
  const articles: NewsArticle[] = [];
  
  // Use Guardian's API if available, otherwise scrape
  const apiKey = process.env.GUARDIAN_API_KEY;
  
  if (apiKey) {
    const url = `https://content.guardianapis.com/search?section=football&tag=football/premierleague&api-key=${apiKey}&page-size=30`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      for (const item of data.response?.results || []) {
        articles.push({
          title: item.webTitle,
          summary: item.fields?.trailText || '',
          url: item.webUrl,
          source: 'guardian',
          publishedAt: new Date(item.webPublicationDate),
          category: classifyArticle(item.webTitle),
          playersAffected: extractPlayerNames(item.webTitle),
          teamsAffected: extractTeamNames(item.webTitle),
          sentiment: analyzeSentiment(item.webTitle),
          reliability: 0.85,
        });
      }
    } catch (error) {
      console.error('Error fetching Guardian API:', error);
    }
  } else {
    // Fallback to scraping
    const url = 'https://www.theguardian.com/football/premierleague';
    
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': USER_AGENT },
      });
      
      const html = await response.text();
      const $ = cheerio.load(html);
      
      $('[data-link-name="article"]').each((_, el) => {
        const $el = $(el);
        const title = $el.find('.fc-item__title').text().trim();
        const link = $el.find('a').attr('href');
        
        if (title) {
          articles.push({
            title,
            summary: '',
            url: link || '',
            source: 'guardian',
            publishedAt: new Date(),
            category: classifyArticle(title),
            playersAffected: extractPlayerNames(title),
            teamsAffected: extractTeamNames(title),
            sentiment: analyzeSentiment(title),
            reliability: 0.85,
          });
        }
      });
    } catch (error) {
      console.error('Error scraping Guardian:', error);
    }
  }
  
  return articles;
}

/**
 * Scrape The Athletic (requires subscription, limited data)
 */
async function scrapeAthletic(): Promise<NewsArticle[]> {
  console.log('Scraping The Athletic...');
  
  // The Athletic requires subscription - we can only get limited public data
  // In production, you'd use their API with proper authentication
  
  const articles: NewsArticle[] = [];
  // Placeholder - would need subscription access
  
  return articles;
}

/**
 * Check if article is Premier League related
 */
function isPremierLeagueRelated(text: string): boolean {
  const plTeams = [
    'Arsenal', 'Aston Villa', 'Bournemouth', 'Brentford', 'Brighton',
    'Chelsea', 'Crystal Palace', 'Everton', 'Fulham', 'Liverpool',
    'Luton', 'Manchester United', 'Manchester City', 'Man Utd', 'Man City',
    'Newcastle', 'Nottingham Forest', 'Sheffield United', 'Tottenham', 'Spurs',
    'West Ham', 'Wolves', 'Wolverhampton', 'Premier League', 'EPL'
  ];
  
  const lowerText = text.toLowerCase();
  return plTeams.some(team => lowerText.includes(team.toLowerCase()));
}

/**
 * Classify article type
 */
function classifyArticle(text: string): string {
  const lowerText = text.toLowerCase();
  
  if (INJURY_KEYWORDS.some(k => lowerText.includes(k))) {
    return 'injury';
  }
  if (TRANSFER_KEYWORDS.some(k => lowerText.includes(k))) {
    return 'transfer';
  }
  if (SUSPENSION_KEYWORDS.some(k => lowerText.includes(k))) {
    return 'suspension';
  }
  if (LINEUP_KEYWORDS.some(k => lowerText.includes(k))) {
    return 'lineup';
  }
  
  return 'general';
}

/**
 * Extract player names from text
 * In production, use NER (Named Entity Recognition) for better accuracy
 */
function extractPlayerNames(text: string): string[] {
  // This is a simplified approach - in production use NLP/NER
  const commonNames = [
    'Haaland', 'Salah', 'Saka', 'Palmer', 'Son', 'Kane',
    'De Bruyne', 'Bruno Fernandes', 'Rashford', 'Alexander-Arnold',
    'Rice', 'Odegaard', 'Foden', 'Watkins', 'Isak', 'Gordon',
    'Bowen', 'Solanke', 'Johnson', 'Jackson', 'Sterling',
    'Martinelli', 'Gabriel', 'Van Dijk', 'Saliba', 'Trippier'
    // Would include full database of player names
  ];
  
  const found: string[] = [];
  for (const name of commonNames) {
    if (text.includes(name)) {
      found.push(name);
    }
  }
  
  return found;
}

/**
 * Extract team names from text
 */
function extractTeamNames(text: string): string[] {
  const teams: Record<string, string[]> = {
    'Arsenal': ['Arsenal', 'Gunners'],
    'Aston Villa': ['Aston Villa', 'Villa'],
    'Bournemouth': ['Bournemouth', 'Cherries'],
    'Brentford': ['Brentford', 'Bees'],
    'Brighton': ['Brighton', 'Seagulls'],
    'Chelsea': ['Chelsea', 'Blues'],
    'Crystal Palace': ['Crystal Palace', 'Palace', 'Eagles'],
    'Everton': ['Everton', 'Toffees'],
    'Fulham': ['Fulham', 'Cottagers'],
    'Liverpool': ['Liverpool', 'Reds'],
    'Manchester City': ['Manchester City', 'Man City', 'City'],
    'Manchester United': ['Manchester United', 'Man Utd', 'United'],
    'Newcastle': ['Newcastle', 'Magpies', 'Toon'],
    'Nottingham Forest': ['Nottingham Forest', 'Forest'],
    'Tottenham': ['Tottenham', 'Spurs'],
    'West Ham': ['West Ham', 'Hammers'],
    'Wolverhampton': ['Wolves', 'Wolverhampton'],
  };
  
  const found: string[] = [];
  for (const [team, aliases] of Object.entries(teams)) {
    if (aliases.some(alias => text.includes(alias))) {
      found.push(team);
    }
  }
  
  return found;
}

/**
 * Analyze sentiment of text
 */
function analyzeSentiment(text: string): 'positive' | 'negative' | 'neutral' {
  const lowerText = text.toLowerCase();
  
  let positiveScore = 0;
  let negativeScore = 0;
  
  for (const word of POSITIVE_KEYWORDS) {
    if (lowerText.includes(word)) positiveScore++;
  }
  
  for (const word of NEGATIVE_KEYWORDS) {
    if (lowerText.includes(word)) negativeScore++;
  }
  
  if (positiveScore > negativeScore) return 'positive';
  if (negativeScore > positiveScore) return 'negative';
  return 'neutral';
}

/**
 * Process and store articles in database
 */
async function processAndStoreArticles(articles: NewsArticle[]): Promise<void> {
  const db = getDatabase();
  
  for (const article of articles) {
    try {
      // Match players mentioned to database IDs
      const matchedPlayerIds: number[] = [];
      
      for (const playerName of article.playersAffected) {
        const player = await db.select({ id: players.id })
          .from(players)
          .where(ilike(players.webName, `%${playerName}%`))
          .limit(1);
        
        if (player.length > 0) {
          matchedPlayerIds.push(player[0].id);
        }
      }
      
      // Generate unique hash for deduplication
      const articleHash = Buffer.from(article.url).toString('base64').slice(0, 32);
      
      // Check if article already exists
      const existing = await db.select()
        .from(newsItems)
        .where(eq(newsItems.url, article.url))
        .limit(1);
      
      if (existing.length > 0) {
        // Update existing
        await db.update(newsItems)
          .set({
            title: article.title,
            summary: article.summary,
            playersAffected: matchedPlayerIds,
            teamsAffected: article.teamsAffected,
            sentiment: article.sentiment,
            reliability: article.reliability,
            updatedAt: new Date(),
          })
          .where(eq(newsItems.url, article.url));
      } else {
        // Insert new
        await db.insert(newsItems).values({
          source: article.source,
          title: article.title,
          summary: article.summary,
          url: article.url,
          publishedAt: article.publishedAt,
          category: article.category,
          playersAffected: matchedPlayerIds,
          teamsAffected: article.teamsAffected,
          sentiment: article.sentiment,
          reliability: article.reliability,
          isProcessed: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    } catch (error) {
      console.error(`Error storing article "${article.title}":`, error);
    }
  }
  
  console.log(`Processed ${articles.length} articles`);
}

/**
 * Get recent news affecting a specific player
 */
export async function getPlayerNews(playerId: number, daysBack: number = 7): Promise<NewsArticle[]> {
  const db = getDatabase();
  
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysBack);
  
  const news = await db.select()
    .from(newsItems)
    .where(gte(newsItems.publishedAt, cutoffDate))
    .limit(100);
  
  // Filter to news affecting this player
  return news
    .filter(item => (item.playersAffected as number[]).includes(playerId))
    .map(item => ({
      title: item.title,
      summary: item.summary || '',
      url: item.url,
      source: item.source,
      publishedAt: item.publishedAt,
      category: item.category,
      playersAffected: [],
      teamsAffected: item.teamsAffected as string[],
      sentiment: item.sentiment as 'positive' | 'negative' | 'neutral',
      reliability: item.reliability,
    }));
}
