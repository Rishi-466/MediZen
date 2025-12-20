
/**
 * MEDIZEN MONGODB SIMULATION LAYER
 * 
 * Since we are running in a browser-only environment, we cannot connect 
 * directly to a MongoDB Atlas cluster without exposing API secrets.
 * 
 * This service mimics the official MongoDB Node.js driver syntax but 
 * persists data to the browser's LocalStorage.
 */

interface MongoDocument {
  _id: string;
  [key: string]: any;
}

class Collection {
  name: string;

  constructor(name: string) {
    this.name = name;
    if (!localStorage.getItem(`db_${name}`)) {
      localStorage.setItem(`db_${name}`, JSON.stringify([]));
    }
  }

  private load(): MongoDocument[] {
    return JSON.parse(localStorage.getItem(`db_${this.name}`) || '[]');
  }

  private save(data: MongoDocument[]) {
    localStorage.setItem(`db_${this.name}`, JSON.stringify(data));
  }

  // --- MongoDB API Simulation ---

  async find(query: any = {}): Promise<MongoDocument[]> {
    const docs = this.load();
    return docs.filter(doc => this.matches(doc, query));
  }

  async findOne(query: any): Promise<MongoDocument | null> {
    const docs = this.load();
    return docs.find(doc => this.matches(doc, query)) || null;
  }

  async insertOne(doc: any): Promise<{ acknowledged: boolean; insertedId: string }> {
    const docs = this.load();
    const newDoc = { ...doc, _id: crypto.randomUUID(), createdAt: new Date() };
    docs.push(newDoc);
    this.save(docs);
    return { acknowledged: true, insertedId: newDoc._id };
  }

  async updateOne(query: any, update: any): Promise<{ matchedCount: number; modifiedCount: number }> {
    const docs = this.load();
    const index = docs.findIndex(doc => this.matches(doc, query));
    
    if (index === -1) return { matchedCount: 0, modifiedCount: 0 };

    // Handle $set operator
    if (update.$set) {
      docs[index] = { ...docs[index], ...update.$set, updatedAt: new Date() };
    } else {
      docs[index] = { ...docs[index], ...update, updatedAt: new Date() };
    }

    this.save(docs);
    return { matchedCount: 1, modifiedCount: 1 };
  }

  async countDocuments(query: any = {}): Promise<number> {
    const docs = await this.find(query);
    return docs.length;
  }

  // Simple query matcher implementation
  private matches(doc: any, query: any): boolean {
    for (const key in query) {
      if (doc[key] !== query[key]) {
        return false;
      }
    }
    return true;
  }
}

class MiniMongo {
  dbName: string;

  constructor(dbName: string) {
    this.dbName = dbName;
  }

  collection(name: string) {
    return new Collection(name);
  }
  
  // Helper for debug
  async clearDatabase() {
    localStorage.clear();
  }
}

export const db = new MiniMongo('medizen_db');
