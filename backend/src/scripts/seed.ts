import { query } from '../config/db';

async function seed() {
  console.log('Starting seeder...');
  
  try {
    const userResult = await query(`SELECT id FROM users WHERE email = $1`, ['sihamkassim735@gmail.com']);
    
    if (userResult.rows.length === 0) {
      console.log('User not found. Please register sihamkassim735@gmail.com first.');
      process.exit(1);
    }
    
    const userId = userResult.rows[0].id;
    console.log(`Found user: ${userId}`);

    // Insert Projects
    const projects = [
      { name: 'Website Redesign', description: 'Overhauling the corporate website for 2026', status: 'active' },
      { name: 'Mobile App Launch', description: 'iOS and Android app launch', status: 'active' },
      { name: 'Marketing Campaign', description: 'Q3 marketing push', status: 'completed' },
      { name: 'Internal Tools', description: 'Building the new CRM', status: 'active' }
    ];

    for (const p of projects) {
      const pRes = await query(
        `INSERT INTO projects (user_id, name, description, status) VALUES ($1, $2, $3, $4) RETURNING id`,
        [userId, p.name, p.description, p.status]
      );
      
      const projectId = pRes.rows[0].id;
      
      // Insert tasks for this project
      const tasks = [
        { title: 'Design System', status: 'completed', priority: 'high' },
        { title: 'Frontend Architecture', status: 'In Progress', priority: 'high' },
        { title: 'Backend APIs', status: 'In Progress', priority: 'medium' },
        { title: 'User Testing', status: 'To Do', priority: 'low' },
        { title: 'Deployment setup', status: 'To Do', priority: 'high' },
      ];

      for (const t of tasks) {
        await query(
          `INSERT INTO tasks (project_id, title, status, priority) VALUES ($1, $2, $3, $4)`,
          [projectId, t.title, t.status, t.priority]
        );
      }
    }

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

seed();
