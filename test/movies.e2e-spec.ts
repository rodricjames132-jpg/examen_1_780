import { Test, TestingModule } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { DataSource } from "typeorm";

const movieData = {
  title: "Inception",
  director: "Christopher Nolan",
  genre: "sci-fi",
  year: 2010,
  rating: 8.8,
  synopsis:
    "A thief who steals corporate secrets through the use of dream-sharing technology.",
};

const updateData = {
  rating: 9.0,
  synopsis: "Updated synopsis for testing purposes.",
};

const invalidUuid = "not-a-valid-uuid";
const nonExistentUuid = "00000000-0000-4000-a000-000000000000";

describe("Movies E2E", () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let createdMovieId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        errorHttpStatusCode: 422,
      }),
    );
    await app.init();

    dataSource = moduleFixture.get<DataSource>(DataSource);
    await dataSource.query("DELETE FROM movies");
  });

  afterAll(async () => {
    await dataSource.query("DELETE FROM movies");
    await app.close();
  });

  // Aquí las pruebas

  describe("/movies/search (e2e)", () => {
    const seedMovies = [
      {
        title: "Inception",
        director: "C. Nolan",
        genre: "sci-fi",
        year: 2010,
        rating: 8.8,
      },
      {
        title: "Interstellar",
        director: "C. Nolan",
        genre: "sci-fi",
        year: 2014,
        rating: 8.6,
      },
      {
        title: "The Godfather",
        director: "F. Coppola",
        genre: "drama",
        year: 1972,
        rating: 9.2,
      },
      {
        title: "Pulp Fiction",
        director: "Q. Tarantino",
        genre: "drama",
        year: 1994,
        rating: 8.9,
      },
      {
        title: "The Dark Knight",
        director: "C. Nolan",
        genre: "action",
        year: 2008,
        rating: 9.0,
      },
      {
        title: "Toy Story",
        director: "J. Lasseter",
        genre: "animation",
        year: 1995,
        rating: 8.3,
      },
    ];

    beforeAll(async () => {
      await dataSource.query("DELETE FROM movies");

      for (const movie of seedMovies) {
        await request(app.getHttpServer())
          .post("/movies")
          .send(movie)
          .expect(201);
      }
    });

    // Prueba D1
    it("debe retornar las 6 peliculas sembradas sin filtros", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search")
        .expect(200);

      expect(response.body).toHaveLength(6);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining([
          "Inception",
          "Interstellar",
          "The Godfather",
          "Pulp Fiction",
          "The Dark Knight",
          "Toy Story",
        ]),
      );
    });

    // Prueba D2
    it("debe filtrar por genero sci-fi y retornar 2 peliculas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=sci-fi")
        .expect(200);

      expect(response.body).toHaveLength(2);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining(["Inception", "Interstellar"]),
      );
    });

    // Prueba D3
    it("debe filtrar por year 1994 y retornar Pulp Fiction", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=1994")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("Pulp Fiction");
    });

    // Prueba D4
    it("debe filtrar por minRating 9.0 y retornar 2 peliculas", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(2);

      const titles = response.body.map(
        (movie: { title: string }) => movie.title,
      );

      expect(titles).toEqual(
        expect.arrayContaining(["The Godfather", "The Dark Knight"]),
      );
    });

    // Prueba D5
    it("debe combinar genre drama y minRating 9.0 y retornar The Godfather", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=drama&minRating=9.0")
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0].title).toBe("The Godfather");
    });

    // Prueba D6
    it("debe retornar array vacio si no hay coincidencias por genre", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?genre=horror")
        .expect(200);

      expect(response.body).toEqual([]);
    });

    // Prueba D7
    it("debe retornar array vacio si no hay coincidencias por year", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=2030")
        .expect(200);

      expect(response.body).toEqual([]);
    });

    // Prueba D8
    it("debe retornar 422 si year es invalido", async () => {
      const response = await request(app.getHttpServer())
        .get("/movies/search?year=invalid")
        .expect(422);

      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringMatching(/year/i)]),
      );
    });
  });
});