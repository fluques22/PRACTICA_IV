import { getPeliculasCollection } from "../config/db.js";
import { getSalasCollection } from "../config/db.js";
import { getSesionesCollection } from "../config/db.js";
import { getReservasCollection } from "../config/db.js";
import type {PeliculaT} from "../models/types.js";
import type {SalaT} from "../models/types.js";
import type {SesionT} from "../models/types.js";
import type {ReservaT} from "../models/types.js";
import {ObjectId} from "mongodb";
import {GraphQLError} from "graphql";

export const resolvers = {
    Query: {
        peliculas : async (_: unknown, args: {genero?: string}) => {
            const peliculas = getPeliculasCollection();
            const pelicula = args.genero ? {genero: args.genero} : {};
            const peliculasfiltradas = peliculas.find(pelicula).toArray();
            return peliculasfiltradas;
        },
        pelicula : async (_: unknown, args: {id: string}) => {
            const peliculas = getPeliculasCollection();
            if(!ObjectId.isValid(args.id)){throw new GraphQLError("ID ERRONEO", {extensions: { code: "BAD_USER_INPUT" }})}
            const peliculasfiltradas = peliculas.findOne({_id: new ObjectId(args.id)});
            return peliculasfiltradas;
        },
        sesion : async (_: unknown, args: {id: string}) => {
            const sesiones = getSesionesCollection();
            if(!ObjectId.isValid(args.id)){throw new GraphQLError("ID ERRONEO", {extensions: { code: "BAD_USER_INPUT" }})}
            const sesionesfiltradas = sesiones.findOne({_id: new ObjectId(args.id)});
            return sesionesfiltradas;
        },
        reservasCliente : async (_: unknown, args: {cliente: string}) => {
            const reservas = getReservasCollection();
            const reservasfiltradas = reservas.find({cliente: args.cliente.toLowerCase()}).toArray();
            return reservasfiltradas;
        },
        sesiones : async (_: unknown, args: {peliculaId?: string, desde?: string, hasta?: string, pagina?: number, limite?: number}) => {
            const sesiones = getSesionesCollection();
            if(args.peliculaId){
                if(!ObjectId.isValid(args.peliculaId)){throw new GraphQLError("ID ERRONEO", {extensions: { code: "BAD_USER_INPUT" }})}
            }

            const id = args.peliculaId ? {peliculaId: new ObjectId(args.peliculaId)} : {};

            let sesionesfiltradas = await sesiones.find(id).toArray();

            if (args.desde) {
                const desde = new Date(args.desde);
                sesionesfiltradas = sesionesfiltradas.filter((s) => {
                    return (new Date(s.inicio)).getTime() >= desde.getTime();
                });
            }

            if (args.hasta) {
                const hasta = new Date(args.hasta);
                sesionesfiltradas = sesionesfiltradas.filter((s) => {
                    return (new Date(s.inicio)).getTime() <= hasta.getTime();
                });
            }
            sesionesfiltradas.sort((a, b) => {
                const fechaA = new Date(a.inicio).getTime();
                const fechaB = new Date(b.inicio).getTime();
                return fechaA - fechaB;
            })
            const pagina = args.pagina ??  1;
            if(pagina < 1){throw new GraphQLError("PAGINA INCORRECTA", {extensions: { code: "BAD_USER_INPUT" }})}
            const limite = args.limite ?? 10;
            if(limite < 1 || limite > 50){throw new GraphQLError("LIMITE INCORRECTO", {extensions: { code: "BAD_USER_INPUT" }})}

            return {pagina: pagina, limite: limite, totalElementos: sesionesfiltradas.length, totalPaginas: Math.ceil(sesionesfiltradas.length/limite), datos: sesionesfiltradas.slice(((pagina-1)*limite), pagina*limite)}
        },
    },
    Mutation: {
        crearPelicula : async (_: unknown, args: {titulo: string, duracionMin: number, edadMinima: number, genero: string}) => {
            const coleccion = getPeliculasCollection();
            if(args.duracionMin <= 0 || !([0, 7, 12, 16, 18].includes(args.edadMinima)) || !args.titulo || !args.genero){
                throw new GraphQLError("PARAMETROS INCORRECTOS", {extensions: { code: "BAD_USER_INPUT" }})
            }

            const aux = await coleccion.findOne({titulo: args.titulo});
            if (aux) {throw new GraphQLError("USUARIO DUPLICADO", {extensions: { code: "CONFLICT" }});}

            const resultado = await coleccion.insertOne(args);
            return await coleccion.findOne({_id: resultado.insertedId});
        },
        crearSala : async (_: unknown, args: {nombre: string, filas: number, butacasPorFila: number}) => {
            const coleccion = getSalasCollection();
            if(args.filas <= 0 || args.butacasPorFila <= 0 || !args.nombre){
                throw new GraphQLError("PARAMETROS INCORRECTOS", {extensions: { code: "BAD_USER_INPUT" }})
            }
            
            const resultado = await coleccion.insertOne(args);
            return await coleccion.findOne({_id: resultado.insertedId});
        }
    },

    Pelicula: {
        id: (_: PeliculaT) => {
            return _._id?.toString();
        },
    sesiones: async (_: PeliculaT) => {
        const id = _._id;
        if (!id) {return [];}
        const coleccion = getSesionesCollection();
        const resultado = await coleccion.find({peliculaId: id}).toArray();
        return resultado;
    }
    },
    Sala: {
        id: (_: SalaT) => {
            return _._id?.toString();
        },
        aforo: (_: SalaT) => {
            return _.filas * _.butacasPorFila;
        }
    },
    Sesion: {
        id: (_: SesionT) => {
            return _._id?.toString();
        },
        pelicula: async (parent: SesionT) => {
            const coleccion = getPeliculasCollection();
            const resultado = await coleccion.findOne({_id: parent.peliculaId});
            return resultado;
        },
        sala: async (parent: SesionT) => {
        const coleccion = getSalasCollection();
        const resultado = await coleccion.findOne({_id: parent.salaId});
        return resultado;
        }
    },
    Reserva: {
        id: (_: ReservaT) => {
            return _._id?.toString();
        },
        sesion: async (_: ReservaT) => {
            const coleccion = getSesionesCollection();
            const resultado = await coleccion.findOne({_id: _.sesionId});
            return resultado;
        }
    }
};