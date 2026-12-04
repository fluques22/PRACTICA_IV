import {MongoClient} from "mongodb";
import type {Collection} from "mongodb";
import type {PeliculaT} from "../models/types.js"
import type {SalaT} from "../models/types.js"
import type {SesionT, ReservaT} from "../models/types.js"

let peliculasCollection: Collection<PeliculaT>;
let salasCollection: Collection<SalaT>;
let sesionesCollection: Collection<SesionT>;
let reservasCollection: Collection<ReservaT>;

const clave = process.env.MONGO_URI;

if(!clave){throw new Error("No existe variable MONGO")} 

const cliente = new MongoClient(clave);

export const connectDB = async () => {
    
    await cliente.connect();

    const db = cliente.db("PracticaIV");

    peliculasCollection = db.collection<PeliculaT>("peliculas");
    salasCollection = db.collection<SalaT>("salas");
    sesionesCollection = db.collection<SesionT>("sesiones");
    reservasCollection = db.collection<ReservaT>("reservas");

    await peliculasCollection.createIndex({titulo : 1}, {unique: true})

    console.log("Mongo conectado");
}

export const getPeliculasCollection = () => {return peliculasCollection}
export const getSalasCollection = () => {return salasCollection}
export const getSesionesCollection = () => {return sesionesCollection}
export const getReservasCollection = () => {return reservasCollection}